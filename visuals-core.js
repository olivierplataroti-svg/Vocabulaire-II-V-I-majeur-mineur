(function(g){'use strict';
const N=g.NotationCore||(typeof require!=='undefined'?require('./notation-core.js'):null);
const MAX_VISUALS=12, MAX_POINTS=18000;
const idOK=v=>typeof v==='string'&&/^[\w-]{1,160}$/.test(v);
function validate(visuals){
  if(visuals===undefined)return;
  if(!Array.isArray(visuals)||visuals.length>MAX_VISUALS)throw Error('Maximum 12 images ou portées par fiche.');
  const ids=new Set();
  for(const v of visuals){
    if(!v||!idOK(v.id)||ids.has(v.id)||typeof v.name!=='string'||v.name.length>200)throw Error('Image ou portée invalide.');
    ids.add(v.id);
    if(v.kind==='image'){
      if(!/^[a-f0-9]{64}$/.test(v.assetId))throw Error('Référence de photo invalide.');
    }else if(v.kind==='staff'){
      if(!['4/4','3/4'].includes(v.meter)||!Array.isArray(v.strokes)||v.strokes.length>2000)throw Error('Portée invalide.');
      let n=0;
      for(const stroke of v.strokes){
        if(!Array.isArray(stroke)||!stroke.length)throw Error('Tracé invalide.');
        n+=stroke.length;
        for(const p of stroke)if(!Array.isArray(p)||p.length!==2||p.some((x,i)=>!Number.isFinite(x)||x<0||x>(i?360:1200)))throw Error('Point de portée invalide.');
      }
      if(n>MAX_POINTS)throw Error('Cette portée contient trop de tracés. Ajouter une autre portée.');
      N.validate(v);
    }else throw Error('Type de support visuel inconnu.');
  }
}
function records(state){return [...(state.licks||[]),...(state.sessions||[]),...(state.variations||[])];}
function assetIds(state){return [...new Set(records(state).flatMap(r=>(r.visuals||[]).filter(v=>v.kind==='image').map(v=>v.assetId)))];}
function validateAssets(assets){
  if(!assets||typeof assets!=='object'||Array.isArray(assets))throw Error('Photos de la sauvegarde invalides.');
  for(const [id,a] of Object.entries(assets))if(!/^[a-f0-9]{64}$/.test(id)||!a||typeof a.dataUrl!=='string'||a.dataUrl.length>3*1024*1024||!/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(a.dataUrl))throw Error('Photo de sauvegarde invalide.');
  return assets;
}
function validateState(state){for(const r of records(state))validate(r.visuals);if(state.visualAssets!==undefined)validateAssets(state.visualAssets);}
const api={MAX_VISUALS,MAX_POINTS,validate,validateAssets,validateState,records,assetIds};
g.VisualCore=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
