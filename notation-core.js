(function(g){'use strict';
const DURATIONS={whole:48,half:24,quarter:12,eighth:6};
const LABELS={whole:'Ronde',half:'Blanche',quarter:'Noire',eighth:'Croche'};
const GEOMETRY={top:118,gap:24,bottom:214,first:140,end:1170,barWidth:257.5};
const WIDE={...GEOMETRY,end:2370,barWidth:557.5};
const geometry=v=>Array.isArray(v.events)?WIDE:GEOMETRY;
const width=v=>geometry(v).end+30;
function displayX(x,v){const g=geometry(v);return x<140?x:x>GEOMETRY.end?g.end+(x-GEOMETRY.end):140+(x-140)*g.barWidth/GEOMETRY.barWidth;}
function legacyX(x,v){const g=geometry(v);return x<140?x:x>g.end?GEOMETRY.end+(x-g.end):140+(x-140)*GEOMETRY.barWidth/g.barWidth;}
const capacity=v=>v.meter==='3/4'?36:48;
const duration=(e,v)=>e.type==='rest'&&e.duration==='whole'?capacity(v):e.triplet?4:DURATIONS[e.duration]*(e.dotted?1.5:1);
const absolute=(e,v)=>e.bar*capacity(v)+e.tick;
function accidentalAt(e,v,seen=new Set()){
  if(e.accidental)return e.accidental==='natural'?'':e.accidental;
  if(seen.has(e.id))return '';seen.add(e.id);
  const prior=(v.events||[]).filter(n=>n.type==='note'&&n.bar===e.bar&&n.step===e.step&&n.tick<e.tick&&n.accidental).sort((a,b)=>b.tick-a.tick)[0];
  if(prior)return prior.accidental==='natural'?'':prior.accidental;
  const tie=(v.links||[]).find(l=>l.type==='tie'&&l.to===e.id),from=tie&&(v.events||[]).find(n=>n.id===tie.from);
  return from?accidentalAt(from,v,seen):'';
}
function position(e,v){const g=geometry(v),left=g.first+e.bar*g.barWidth;return {x:e.type==='rest'&&e.duration==='whole'?left+g.barWidth/2:left+32+e.tick/capacity(v)*(g.barWidth-58),y:g.bottom-e.step*12};}
function snap(x,y,v,tool={}){
  const g=geometry(v),bar=Math.max(0,Math.min(3,Math.floor((x-g.first)/g.barWidth))),left=g.first+bar*g.barWidth;
  const grid=tool.triplet?4:6;
  const tick=tool.duration==='whole'?0:Math.max(0,Math.min(capacity(v)-grid,Math.round((x-left-32)/(g.barWidth-58)*capacity(v)/grid)*grid));
  return {bar,tick,step:Math.max(-4,Math.min(14,Math.round((GEOMETRY.bottom-y)/12)))};
}
function validate(v){
  const events=v.events||[],links=v.links||[];
  if(!Array.isArray(events)||events.length>128||!Array.isArray(links)||links.length>128)throw Error('Partition trop chargée. Ajoute une autre portée.');
  const ids=new Map();
  for(const e of events){
    if(!e||typeof e.id!=='string'||!/^[\w-]{1,160}$/.test(e.id)||ids.has(e.id)||!['note','rest'].includes(e.type)||!Object.hasOwn(DURATIONS,e.duration)||!Number.isInteger(e.bar)||e.bar<0||e.bar>3||!Number.isInteger(e.tick)||e.tick<0||!Number.isInteger(e.step)||e.step< -4||e.step>14||!['','sharp','flat','natural'].includes(e.accidental)||typeof e.dotted!=='boolean'||typeof e.triplet!=='boolean'||e.triplet&&(e.duration!=='eighth'||e.dotted))throw Error('Une note ou un silence est invalide.');
    if(e.type==='rest'&&e.duration==='whole'&&e.dotted)throw Error('Le silence de mesure ne prend pas de point.');
    if(e.tick+duration(e,v)>capacity(v))throw Error('Cette durée dépasse la fin de la mesure. Place la note plus tôt ou choisis une durée plus courte.');
    for(const old of ids.values())if(old.bar===e.bar&&e.tick<old.tick+duration(old,v)&&old.tick<e.tick+duration(e,v))throw Error('Cet emplacement est déjà occupé. Utilise « Sélectionner » pour modifier ou déplacer la note.');
    ids.set(e.id,e);
  }
  const seen=new Set(),pairs=new Set();
  for(const l of links){
    const a=ids.get(l?.from),b=ids.get(l?.to),pair=l?.type+':'+l?.from+':'+l?.to;
    if(!l||typeof l.id!=='string'||!/^[\w-]{1,160}$/.test(l.id)||seen.has(l.id)||pairs.has(pair)||!['tie','slur'].includes(l.type)||!a||!b||a.type!=='note'||b.type!=='note'||absolute(a,v)>=absolute(b,v))throw Error('Une liaison est invalide.');
    if(l.type==='tie'&&(a.step!==b.step||absolute(a,v)+duration(a,v)!==absolute(b,v)||b.accidental&&accidentalAt(a,v)!==(b.accidental==='natural'?'':b.accidental)))throw Error('La prolongation relie deux notes consécutives de même hauteur. Pour des hauteurs différentes, choisis « Liaison de phrase ».');
    seen.add(l.id);pairs.add(pair);
  }
  return v;
}
function replace(v,event){const candidate={...v,events:(v.events||[]).filter(e=>e.id!==event.id).concat(event)};validate(candidate);v.events=candidate.events;return event;}
function move(v,id,target){
  const before=(v.events||[]).find(e=>e.id===id);if(!before)throw Error('Choisis une note à déplacer.');
  const changed={...before,...target},events=v.events.map(e=>({...e}));
  const occupant=events.find(e=>e.id!==id&&e.bar===changed.bar&&e.tick===changed.tick);
  if(occupant&&duration(occupant,v)===duration(before,v)){occupant.bar=before.bar;occupant.tick=before.tick;}
  Object.assign(events.find(e=>e.id===id),changed);
  // Moving a tied pitch vertically keeps the prolongation intact.
  if(changed.step!==before.step){const connected=new Set([id]);let added=true;while(added){added=false;for(const l of v.links||[])if(l.type==='tie'&&(connected.has(l.from)||connected.has(l.to))){for(const end of [l.from,l.to])if(!connected.has(end)){connected.add(end);added=true;}}}for(const e of events)if(connected.has(e.id))e.step=changed.step;}
  validate({...v,events});v.events=events;return changed;
}
function remove(v,id){v.events=(v.events||[]).filter(e=>e.id!==id);v.links=(v.links||[]).filter(l=>l.from!==id&&l.to!==id);}
function link(v,from,to,type,id){
  const events=v.events||[];let a=events.find(e=>e.id===from),b=events.find(e=>e.id===to);if(!a||!b)throw Error('Choisis deux notes sur la portée.');
  if(absolute(a,v)>absolute(b,v))[a,b]=[b,a];
  const existing=(v.links||[]).find(l=>l.from===a.id&&l.to===b.id&&l.type===type);
  const links=existing?v.links.filter(l=>l.id!==existing.id):[...(v.links||[]),{id,from:a.id,to:b.id,type}];
  validate({...v,links});v.links=links;
}
function hit(v,x,y){let best=null,distance=30;for(const e of v.events||[]){const p=position(e,v),head=Math.hypot(p.x-x,p.y-y),stem=e.type==='note'&&e.duration!=='whole'&&Math.abs(y-p.y)<82?Math.abs(p.x-x)+14:Infinity,d=Math.min(head,stem);if(d<distance){best=e;distance=d;}}return best;}
function pitch(e){const names=['Mi','Fa','Sol','La','Si','Do','Ré'];return names[((e.step%7)+7)%7]+({'sharp':'♯','flat':'♭','natural':'♮'}[e.accidental]||'');}
const api={DURATIONS,LABELS,GEOMETRY,geometry,width,displayX,legacyX,capacity,duration,absolute,position,snap,validate,replace,move,remove,link,hit,pitch};g.NotationCore=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
