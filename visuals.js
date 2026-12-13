(function(g){'use strict';
const VC=g.VisualCore, E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Bravura gClef (U+E050), Steinberg, SIL OFL 1.1; see vendor/Bravura-LICENSE.txt.
// Font coordinates: 250 units per staff space, origin on the G line.
const TREBLE_CLEF=new Path2D("M376 415C374 427 376 428 382 434C398 449 419 470 438 491C522 583 572 702 572 815C572 902 548 988 507 1048C492 1070 466 1098 455 1098C441 1098 410 1072 390 1050C316 968 292 843 292 739C292 681 299 616 306 575C308 563 309 561 297 551C233 498 164 437 112 373C43 287 0 194 0 87C0 -87 119 -252 364 -252C387 -252 413 -250 433 -246C444 -244 446 -243 448 -255C460 -322 475 -409 475 -456C475 -604 375 -622 316 -622C262 -622 236 -606 236 -593C236 -586 245 -583 268 -576C299 -567 335 -540 335 -482C335 -427 300 -380 239 -380C172 -380 132 -433 132 -495C132 -560 171 -658 322 -658C389 -658 519 -628 519 -458C519 -401 501 -306 490 -244C488 -232 489 -233 503 -227C604 -187 671 -102 671 11C671 139 577 252 430 252C404 252 404 252 401 270ZM470 943C503 943 530 916 530 861C530 792 497 728 419 650C403 634 379 611 356 591C349 585 345 586 343 599C339 625 337 659 337 691C337 847 409 943 470 943ZM361 262C364 243 364 244 346 238C258 208 201 129 201 44C201 -46 248 -110 316 -133C324 -136 336 -139 343 -139C351 -139 355 -134 355 -128C355 -121 347 -118 340 -115C298 -97 268 -54 268 -8C268 49 307 92 368 109C384 113 386 112 388 101L438 -197C440 -208 439 -208 424 -211C408 -214 388 -216 368 -216C193 -216 80 -119 80 20C80 79 90 158 173 252C233 319 279 356 326 394C336 402 338 401 340 390ZM430 103C428 115 429 118 441 117C522 110 589 42 589 -46C589 -109 551 -160 495 -188C483 -194 481 -194 479 -182Z");
let dbPromise;
function db(){return dbPromise??=(new Promise((resolve,reject)=>{
  const r=indexedDB.open('vocabulaire-visuals-v1',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('images');
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(Error('Les photos ne peuvent pas être enregistrées dans ce navigateur.'));
})).catch(e=>{dbPromise=null;throw e;});}
async function get(id){const d=await db();return new Promise((resolve,reject)=>{const r=d.transaction('images').objectStore('images').get(id);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function putAll(assets){
  const entries=Object.entries(assets);if(!entries.length)return;
  const d=await db();return new Promise((resolve,reject)=>{
    const tx=d.transaction('images','readwrite');
    for(const [id,a] of entries)tx.objectStore('images').put(a,id);
    tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(Error('Photos non enregistrées : vérifier l’espace disponible.'));
  });
}
async function hash(data){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data)))].map(x=>x.toString(16).padStart(2,'0')).join('');}
async function prepareAssets(state){
  const assets=VC.validateAssets(state.visualAssets||{});
  for(const [id,a]of Object.entries(assets))if(await hash(a.dataUrl)!==id)throw Error('Une photo de la sauvegarde est corrompue.');
  for(const id of VC.assetIds(state))if(!assets[id]&&!await get(id))throw Error('Une photo manque dans cette sauvegarde.');
  return assets;
}
async function exportAssets(state){
  const out={};
  for(const id of VC.assetIds(state)){const a=await get(id);if(!a)throw Error('Une photo manque. Réimporte-la avant de sauvegarder.');out[id]=a;}
  return out;
}
async function photo(file){
  if(file.size>25*1024*1024)throw Error('Photo trop volumineuse : maximum 25 Mo.');
  const url=URL.createObjectURL(file),img=new Image();
  try{
    await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('Photo non lisible. Essaie une image JPEG ou PNG.'));img.src=url;});
    const scale=Math.min(1,2200/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
    const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
    let dataUrl=canvas.toDataURL('image/jpeg',.88);
    if(dataUrl.length>3*1024*1024)dataUrl=canvas.toDataURL('image/jpeg',.65);
    const id=await hash(dataUrl),a={dataUrl};VC.validateAssets({[id]:a});await putAll({[id]:a});
    return {id:crypto.randomUUID(),kind:'image',name:file.name.slice(0,200)||'Ma variation',assetId:id};
  }finally{URL.revokeObjectURL(url);}
}
function draw(canvas,v,editor={}){
  const g0=g.NotationCore,geo=g0.geometry(v),w=g0.width(v),c=canvas.getContext('2d');
  if(canvas.width!==w)canvas.width=w;if(canvas.height!==360)canvas.height=360;
  canvas.style.width=(w*.8)+'px';canvas.dataset.scoreWidth=String(w);
  c.fillStyle='#fff';c.fillRect(0,0,w,360);c.strokeStyle='#777';c.lineWidth=1;
  const start=28,end=geo.end,top=118,gap=24,first=140,bar=geo.barWidth;
  for(let i=0;i<5;i++){c.beginPath();c.moveTo(start,top+i*gap);c.lineTo(end,top+i*gap);c.stroke();}
  c.lineWidth=2;for(let i=0;i<=4;i++){const x=i?first+i*bar:start;c.beginPath();c.moveTo(x,top);c.lineTo(x,top+4*gap);c.stroke();}
  c.fillStyle='#222';
  // The G-clef curl encloses the second line from the bottom in both metres.
  // A fixed outline avoids platform-dependent Unicode fallback size and baseline.
  c.save();c.translate(34,top+3*gap);c.scale(gap/250,-gap/250);c.fill(TREBLE_CLEF);c.restore();
  c.font='bold 34px Georgia, serif';c.fillText(v.meter[0],110,160);c.fillText('4',110,197);
  c.font='18px sans-serif';c.fillStyle='#777';for(let i=0;i<4;i++)c.fillText(String(i+1),first+i*bar+12,88);
  c.strokeStyle='#34263e';c.fillStyle='#34263e';c.lineWidth=2.8;c.lineCap='round';c.lineJoin='round';
  for(const stroke of v.strokes){if(stroke.length===1){c.beginPath();c.arc(g0.displayX(stroke[0][0],v),stroke[0][1],1.4,0,Math.PI*2);c.fill();continue;}c.beginPath();stroke.forEach(([x,y],i)=>i?c.lineTo(g0.displayX(x,v),y):c.moveTo(g0.displayX(x,v),y));c.stroke();}
  g.NotationRender.draw(c,v,editor);
}
function navigation(){return '<div class="score-navigation" aria-label="Défiler dans la portée"><span>Afficher :</span>'+[0,1,2,3].map(i=>'<button type="button" class="button secondary compact" data-score-measure="'+i+'">Mesure '+(i+1)+'</button>').join('')+'</div>';}
function preview(visuals=[],expandable=true){VC.validate(visuals);return visuals.length?`<div class="visual-gallery">${visuals.map(v=>`<figure class="visual-preview" data-score-area><figcaption>${E(v.name)}${v.kind==='staff'?' · 4 mesures · '+v.meter:''}</figcaption>${v.kind==='image'?`<img data-visual-image="${v.assetId}" alt="${E(v.name)}" loading="lazy">`:`<div class="visual-canvas-scroll" data-score-scroll><canvas data-visual-staff="${E(JSON.stringify(v))}" role="img" aria-label="${E(v.name)}"></canvas></div>${navigation()}`}${expandable?`<button type="button" class="button ghost compact visual-enlarge" data-visual-open="${E(JSON.stringify(v))}">Agrandir la partition</button>`:''}</figure>`).join('')}</div>`:'';}
async function hydrate(root=document){
  for(const c of root.querySelectorAll('canvas[data-visual-staff]:not([data-painted])')){draw(c,JSON.parse(c.dataset.visualStaff));c.dataset.painted='yes';}
  for(const img of root.querySelectorAll('img[data-visual-image]:not([data-loading])')){
    img.dataset.loading='yes';try{const a=await get(img.dataset.visualImage);if(a)img.src=a.dataUrl;else img.alt='Photo absente : réimporte la sauvegarde complète.';}catch{img.alt='Photo indisponible sur cet appareil.';}
  }
}
function mount(form,visuals=[]){
  const host=form.querySelector('[data-visual-editor]');if(!host)return;
  let items=JSON.parse(JSON.stringify(visuals)),busy=false,pending=false;
  const notationStates=new Map(),notationControllers=new Map();
  const notify=msg=>{host.querySelector('[data-visual-message]').textContent=msg;};
  function canAdd(){if(items.length>=VC.MAX_VISUALS){notify('Maximum 12 photos ou portées par fiche.');return false;}return true;}
  function render(){
    host.innerHTML=`<h3>Ma variation en partition</h3><p class="hint">Ajoute une photo, ou place des notes et silences au stylet. Quatre mesures en 4/4 ou 3/4 ; l’écriture libre reste disponible.</p><div class="actions"><button type="button" class="button secondary compact" data-visual-action="photo">Importer une photo</button><button type="button" class="button secondary compact" data-visual-action="4/4">+ Portée 4/4</button><button type="button" class="button secondary compact" data-visual-action="3/4">+ Portée 3/4</button></div><input type="file" accept="image/*" data-visual-file hidden><p class="hint" role="status" data-visual-message></p><div class="visual-items">${items.map((v,i)=>`<section class="visual-item" data-score-area data-visual-index="${i}"><label>Nom du support<input data-visual-name value="${E(v.name)}" maxlength="200" aria-label="Nom du support ${i+1}"></label>${v.kind==='staff'?`<div class="visual-tools"><label>Mesure<select data-visual-meter><option ${v.meter==='4/4'?'selected':''}>4/4</option><option ${v.meter==='3/4'?'selected':''}>3/4</option></select></label><button type="button" class="button secondary compact" data-visual-action="undo">Annuler la dernière action</button><button type="button" class="button ghost compact" data-visual-action="clear">Effacer la portée</button></div><div data-notation-ui></div><div class="visual-canvas-scroll" data-score-scroll><canvas class="visual-canvas" aria-label="Placer ou modifier les notes sur quatre mesures" role="img"></canvas></div>${navigation()}`:`<img data-visual-image="${v.assetId}" alt="${E(v.name)}">`}<button type="button" class="button danger compact" data-visual-action="remove">Retirer ce support</button></section>`).join('')}</div><p class="hint">Enregistre la séance ou la variation pour conserver ces supports. Ils sont inclus dans « Exporter ma sauvegarde ».</p>`;
    items.forEach((v,i)=>{if(v.kind==='staff'){const entry=host.querySelector(`[data-visual-index="${i}"]`);if(!notationStates.has(v.id))notationStates.set(v.id,g.NotationUI.state());notationControllers.set(v.id,g.NotationUI.bind(entry,v,notationStates.get(v.id),{draw:editor=>draw(entry.querySelector('canvas'),v,editor),message:notify,pending:value=>{pending=value;}}));}});hydrate(host);
  }
  host.onclick=async e=>{
    const b=e.target.closest('[data-visual-action]');if(!b)return;e.preventDefault();e.stopPropagation();if(busy)return;
    const action=b.dataset.visualAction,i=Number(b.closest('[data-visual-index]')?.dataset.visualIndex),v=items[i];
    if(action==='photo'){if(canAdd())host.querySelector('[data-visual-file]').click();return;}
    if(['4/4','3/4'].includes(action)){if(canAdd()){items.push({id:crypto.randomUUID(),kind:'staff',name:'Ma variation',meter:action,strokes:[],events:[],links:[]});render();}return;}
    if(action==='remove'){items.splice(i,1);render();}
    if(action==='undo')notationControllers.get(v.id).undo();
    if(action==='clear'&&confirm('Effacer les notes, liaisons et tracés de cette portée ?'))notationControllers.get(v.id).clear();
  };
  host.oninput=e=>{if(e.target.matches('[data-visual-name]'))items[Number(e.target.closest('[data-visual-index]').dataset.visualIndex)].name=e.target.value;};
  host.onchange=async e=>{
    if(e.target.matches('[data-visual-meter]')){const i=Number(e.target.closest('[data-visual-index]').dataset.visualIndex);notationControllers.get(items[i].id).setMeter(e.target.value);}
    if(e.target.matches('[data-visual-file]')){
      const file=e.target.files?.[0];if(!file)return;busy=true;notify('Enregistrement de la photo…');
      try{items.push(await photo(file));render();notify('Photo prête. Enregistre le formulaire pour la conserver.');}catch(x){notify(x.message);}finally{busy=false;}
    }
  };
  form._hasVisuals=()=>items.length>0;
  form._getVisuals=()=>{if(busy||pending)throw Error('Termine l’ajout de la photo ou le tracé avant d’enregistrer.');VC.validate(items);return JSON.parse(JSON.stringify(items));};
  render();
}
function read(form){return form._getVisuals?.()||[];}
function section(){return '<section class="visual-editor wide" data-visual-editor></section>';}
function showForStage(form){const el=form.querySelector('[data-visual-editor]'),stage=form.querySelector('[name="stage"]');if(el&&stage)el.hidden=stage.value!=='variation'&&!form._hasVisuals?.();}
document.addEventListener('change',e=>{if(e.target.matches('form [name="stage"]'))showForStage(e.target.form);});
new MutationObserver(()=>{hydrate();}).observe(document.body,{childList:true,subtree:true});
document.addEventListener('click',e=>{const b=e.target.closest('[data-score-measure]');if(!b)return;e.preventDefault();const area=b.closest('[data-score-area]'),scroller=area.querySelector('[data-score-scroll]'),canvas=scroller.querySelector('canvas');const nativeWidth=Number(canvas.dataset.scoreWidth)||1200;const barWidth=(nativeWidth-170)/4;scroller.scrollTo({left:Number(b.dataset.scoreMeasure)===0?0:Math.max(0,(140+Number(b.dataset.scoreMeasure)*barWidth-28)*canvas.getBoundingClientRect().width/nativeWidth),behavior:'smooth'});});
let openViewer;
document.addEventListener('click',e=>{const b=e.target.closest('[data-visual-open]');if(!b||!openViewer)return;e.preventDefault();const v=JSON.parse(b.dataset.visualOpen);openViewer(E(v.name),'Ta partition personnelle',`<div class="modal-body">${preview([v],false)}</div>`,true);document.querySelector('#modal').classList.add('visual-viewer');});
g.VariationVisuals={mount,read,section,preview,showForStage,hydrate,draw,exportAssets,prepareAssets,putAll,hash,configure:({modal})=>{openViewer=modal;}};
})(window);
