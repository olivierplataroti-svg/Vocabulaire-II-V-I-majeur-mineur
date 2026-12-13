/* Only encrypted catalogues are shipped in the public repository. The
   decryption key is supplied in a private activation link's URL fragment. */
(function(g){'use strict';
const match=location.hash.match(/^#collection=([A-Za-z0-9_-]{43})$/);
g.loadLickCollection=async function(){
  if(!match)return null;
  const decode=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
  const response=await fetch('./collections/blues-10.enc.json',{cache:'no-store'});
  if(!response.ok)throw Error('La collection n’est pas encore disponible. Réouvre le lien dans un instant.');
  const payload=await response.json();
  const key=await crypto.subtle.importKey('raw',decode(match[1]),'AES-GCM',false,['decrypt']);
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(payload.iv)},key,decode(payload.data));
  const data=JSON.parse(new TextDecoder().decode(plain));
  if(data.format!=='lick-collection-v1'||!Array.isArray(data.licks)||data.licks.length!==10)throw Error('Collection invalide.');
  for(const l of data.licks)g.LickCore.validateLick(g.LickCore.makeLick(l));
  return data.licks;
};
})(window);
