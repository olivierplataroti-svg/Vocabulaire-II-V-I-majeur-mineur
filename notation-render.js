(function(g){'use strict';
const N=g.NotationCore,G=Object.fromEntries(Object.entries(g.NotationGlyphs).map(([k,p])=>[k,new Path2D(p)]));
function glyph(c,name,x,y,scale=.08){c.save();c.translate(x,y);c.scale(scale,-scale);c.fill(G[name]);c.restore();}
function icon(name,duration){return `<svg viewBox="-60 -950 850 1300" aria-hidden="true"><g transform="scale(1,-1)"><path d="${g.NotationGlyphs[name]}"/>${duration&&duration!=='whole'?'<path d="M280 0V800" fill="none" stroke="currentColor" stroke-width="24"/>':''}${duration==='eighth'?`<path transform="translate(280 800)" d="${g.NotationGlyphs.flagUp}"/>`:''}</g></svg>`;}
function drawMeter(c,meter,{x=126,top=118,gap=24}={}){
  // SMuFL time-signature digits each span two staff spaces, centred above
  // and below the middle staff line. No slash is used in engraved notation.
  const scale=gap/250;
  c.save();c.fillStyle='#222';
  const numerator=meter==='3/4'?'time3':'time4';
  glyph(c,numerator,x-(numerator==='time3'?210.5:235)*scale,top+gap,scale);
  glyph(c,'time4',x-235*scale,top+3*gap,scale);
  c.restore();
}
function draw(c,v,ui={}){
  const all=(v.events||[]).slice().sort((a,b)=>N.absolute(a,v)-N.absolute(b,v)),positions=new Map(all.map(e=>[e.id,N.position(e,v)]));
  const scalings=new Map();
  for(let bar=0;bar<4;bar++){
    const es=all.filter(e=>e.bar===bar);let scale=.08;
    for(let i=1;i<es.length;i++)scale=Math.min(scale,(positions.get(es[i].id).x-positions.get(es[i-1].id).x)*.82/295);
    scalings.set(bar,Math.max(.04,scale));
  }
  c.save();c.fillStyle='#25202b';c.strokeStyle='#25202b';c.lineWidth=2;c.lineCap='round';
  if(ui.mode&&ui.mode!=='free'){
    c.save();c.strokeStyle='#d9c9e6';c.lineWidth=1;c.setLineDash([3,5]);
    for(let bar=0;bar<4;bar++)for(let beat=0;beat<N.capacity(v)/12;beat++){
      const p=N.position({bar,tick:beat*12,step:0},v);c.beginPath();c.moveTo(p.x,102);c.lineTo(p.x,238);c.stroke();
      c.fillStyle='#987da8';c.font='15px sans-serif';c.fillText(String(beat+1),p.x-4,294);
    }
    c.strokeStyle='#ede3f2';
    const subdivisions=ui.triplet?3:2;
    for(let bar=0;bar<4;bar++)for(let beat=0;beat<N.capacity(v)/12;beat++)for(let part=1;part<subdivisions;part++){
      const p=N.position({bar,tick:beat*12+part*12/subdivisions,step:0},v);c.beginPath();c.moveTo(p.x,122);c.lineTo(p.x,216);c.stroke();
    }
    c.restore();
  }
  const beamGroups=[],beamed=new Set(),stemEnds=new Map();
  let group=[];
  function flush(){if(group.length>1){beamGroups.push(group);for(const e of group)beamed.add(e.id);}group=[];}
  for(const e of all){
    const prev=group.at(-1);
    if(e.type!=='note'||e.duration!=='eighth'||e.dotted){flush();continue;}
    if(prev&&(prev.bar!==e.bar||prev.triplet!==e.triplet||Math.floor(prev.tick/12)!==Math.floor(e.tick/12)||prev.tick+N.duration(prev,v)!==e.tick))flush();
    group.push(e);
  }
  flush();
  for(const es of beamGroups){
    const up=es.reduce((sum,e)=>sum+e.step,0)/es.length<4;
    const beamY=up?Math.min(...es.map(e=>positions.get(e.id).y))-76:Math.max(...es.map(e=>positions.get(e.id).y))+76;
    for(const e of es)stemEnds.set(e.id,{up,y:beamY});
  }
  for(const e of all){
    const p=positions.get(e.id),s=scalings.get(e.bar),width=(e.duration==='whole'?422:295)*s;
    if(ui.selected===e.id||ui.linkStart===e.id){c.save();c.strokeStyle='#a45dc5';c.lineWidth=2.5;c.beginPath();c.ellipse(p.x,p.y,width/2+8,19,0,0,Math.PI*2);c.stroke();c.restore();}
    if(e.type==='rest'){
      const name={whole:'restWhole',half:'restHalf',quarter:'restQuarter',eighth:'restEighth'}[e.duration];
      const ry=e.duration==='whole'?142:e.duration==='half'?166:166;
      glyph(c,name,p.x-11,ry);if(e.dotted){c.beginPath();c.arc(p.x+19,154,3,0,Math.PI*2);c.fill();}continue;
    }
    // Ledger lines share the same twelve-pixel pitch steps as the staff grid.
    for(let step=-2;step>=e.step;step-=2){const y=214-step*12;c.beginPath();c.moveTo(p.x-width/2-7,y);c.lineTo(p.x+width/2+7,y);c.stroke();}
    for(let step=10;step<=e.step;step+=2){const y=214-step*12;c.beginPath();c.moveTo(p.x-width/2-7,y);c.lineTo(p.x+width/2+7,y);c.stroke();}
    if(e.accidental)glyph(c,e.accidental,p.x-width/2-25,p.y,.075);
    glyph(c,e.duration==='whole'?'whole':e.duration==='half'?'half':'black',p.x-width/2,p.y,s);
    if(e.dotted){const dy=e.step%2===0?-8:0;c.beginPath();c.arc(p.x+width/2+8,p.y+dy,3,0,Math.PI*2);c.fill();}
    if(e.duration!=='whole'){
      const stem=stemEnds.get(e.id)||{up:e.step<4,y:p.y+(e.step<4?-76:76)};stemEnds.set(e.id,stem);
      const x=p.x+(stem.up?width/2-1:-width/2+1);c.beginPath();c.moveTo(x,p.y+(stem.up?-2:2));c.lineTo(x,stem.y);c.stroke();
      if(e.duration==='eighth'&&!beamed.has(e.id))glyph(c,stem.up?'flagUp':'flagDown',x,stem.y,.08);
    }
  }
  for(const es of beamGroups){
    const first=es[0],last=es.at(-1),stem=stemEnds.get(first.id),s=scalings.get(first.bar),offset=(stem.up?1:-1)*(295*s/2-1);
    const x1=positions.get(first.id).x+offset,x2=positions.get(last.id).x+offset;
    c.fillRect(x1,stem.y-(stem.up?0:6),x2-x1,6);
  }
  const triplets=new Map();
  for(const e of all.filter(e=>e.triplet)){const key=e.bar+':'+Math.floor(e.tick/12);if(!triplets.has(key))triplets.set(key,[]);triplets.get(key).push(e);}
  for(const es of triplets.values()){
    const e=es[0],tick=Math.floor(e.tick/12)*12,left=N.position({...e,tick},v).x-10,right=N.position({...e,tick:tick+8},v).x+10;
    const up=es.every(e=>e.type==='rest')||es.reduce((a,e)=>a+e.step,0)/es.length<4;
    const y=up?Math.min(...es.map(e=>positions.get(e.id).y))-96:Math.max(...es.map(e=>positions.get(e.id).y))+106;
    c.font='italic 22px Georgia, serif';c.textAlign='center';c.fillText('3',(left+right)/2,y);
    if(es.length<3||es.some(e=>e.type==='rest')){c.lineWidth=1.5;c.beginPath();c.moveTo(left,y+4);c.lineTo(left,y-4);c.lineTo((left+right)/2-12,y-4);c.moveTo((left+right)/2+12,y-4);c.lineTo(right,y-4);c.lineTo(right,y+4);c.stroke();c.lineWidth=2;}
    c.textAlign='start';
  }
  for(const l of v.links||[]){
    const a=all.find(e=>e.id===l.from),b=all.find(e=>e.id===l.to),p=positions.get(l.from),q=positions.get(l.to);if(!a||!b)continue;
    const below=a.step<4,sign=below?1:-1,y1=p.y+sign*18,y2=q.y+sign*18,lift=(l.type==='tie'?18:Math.min(34,Math.max(8,(q.x-p.x)*.18)))*sign;
    c.lineWidth=l.type==='tie'?2.2:2.5;c.beginPath();c.moveTo(p.x+4,y1);c.bezierCurveTo(p.x+(q.x-p.x)*.22,y1+lift,q.x-(q.x-p.x)*.22,y2+lift,q.x-4,y2);c.stroke();
  }
  c.restore();
}
g.NotationRender={draw,drawMeter,icon};
})(window);
