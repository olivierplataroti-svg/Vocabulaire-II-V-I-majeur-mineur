(function(g){'use strict';
const N=g.NotationCore,R=g.NotationRender,VC=g.VisualCore;
const clone=x=>JSON.parse(JSON.stringify(x));
function state(){return {mode:'place',duration:'quarter',rest:false,accidental:'',dotted:false,triplet:false,selected:null,linkStart:null,history:[]};}
function bind(entry,v,u,api){
  const canvas=entry.querySelector('canvas'),panel=entry.querySelector('[data-notation-ui]');
  let pointer=null,start=null,stroke=null,moved=false,down=null;
  const paint=()=>api.draw(u),message=api.message;
  function remember(before){u.history.push(before);if(u.history.length>24)u.history.shift();}
  function edit(fn){const before=clone(v);try{fn();VC.validate([v]);remember(before);refresh();return true;}catch(e){Object.keys(v).forEach(k=>delete v[k]);Object.assign(v,before);const e0=selected();if(e0){u.duration=e0.duration;u.rest=e0.type==='rest';u.accidental=e0.accidental;u.dotted=e0.dotted;u.triplet=e0.triplet;}message(e.message);refresh();return false;}}
  function selected(){return (v.events||[]).find(e=>e.id===u.selected);}
  function apply(){if(u.rest&&u.duration==='whole')u.dotted=false;const e=selected();if(e)edit(()=>N.replace(v,{...e,duration:u.duration,type:u.rest?'rest':'note',step:u.rest?4:e.step,accidental:u.rest?'':u.accidental,dotted:u.dotted,triplet:u.triplet}));else refresh();}
  function refresh(){
    entry.querySelector('[data-visual-meter]').value=v.meter;
    if(u.selected&&!selected())u.selected=null;
    const help={place:'Choisis une figure, puis touche la portée. Les traits verticaux repèrent les temps.',select:'Touche une note pour la modifier. Fais-la glisser pour changer sa hauteur ou son emplacement.',erase:'Touche une note, un silence ou un trait manuscrit pour le retirer.',tie:'Touche les deux notes à prolonger : même hauteur et durées consécutives. Retouche les deux pour retirer la liaison.',slur:'Touche la première puis la dernière note de la phrase. Retouche les deux pour retirer la liaison.',free:'Écris librement au stylet. Les notes déjà placées restent conservées.'}[u.mode];
    panel.innerHTML=`<div class="notation-modes"><label>Outil<select data-not-mode>${[['place','Placer des notes'],['select','Sélectionner / déplacer'],['erase','Gomme'],['tie','Liaison de prolongation'],['slur','Liaison de phrase'],['free','Écriture libre']].map(([value,label])=>`<option value="${value}" ${u.mode===value?'selected':''}>${label}</option>`).join('')}</select></label><div class="notation-durations" role="group" aria-label="Durée de la note">${Object.entries(N.LABELS).map(([value,label])=>`<button type="button" class="button secondary compact ${u.duration===value&&!u.triplet?'chosen':''}" aria-pressed="${u.duration===value&&!u.triplet}" data-not-duration="${value}">${R.icon({whole:'whole',half:'half',quarter:'black',eighth:'black'}[value],value)}<span>${label}</span></button>`).join('')}<button type="button" class="button secondary compact ${u.triplet?'chosen':''}" aria-pressed="${u.triplet}" data-not-triplet>Triolet de croches</button></div></div><div class="notation-options"><label>Altération<select data-not-accidental ${u.rest?'disabled':''}>${[['','Aucune'],['sharp','♯ Dièse'],['flat','♭ Bémol'],['natural','♮ Bécarre']].map(([value,label])=>`<option value="${value}" ${u.accidental===value?'selected':''}>${label}</option>`).join('')}</select></label><label class="check"><input type="checkbox" data-not-rest ${u.rest?'checked':''}>Silence</label><label class="check"><input type="checkbox" data-not-dot ${u.dotted?'checked':''} ${u.triplet||u.rest&&u.duration==='whole'?'disabled':''}>Pointée</label>${selected()?'<button type="button" class="button danger compact" data-not-delete>Supprimer la sélection</button>':''}</div><p class="hint notation-help">${help}${u.triplet?' Triolet : place trois croches sur un même temps.':''}${selected()?' Sélection : '+(selected().type==='rest'?'silence':N.pitch(selected()))+'.':''}</p><div class="notation-counts">${[0,1,2,3].map(bar=>{const ticks=(v.events||[]).filter(e=>e.bar===bar).reduce((n,e)=>n+N.duration(e,v),0);return `<span>M${bar+1} · ${Number((ticks/12).toFixed(2))}/${N.capacity(v)/12} temps</span>`;}).join('')}</div>`;
    panel.querySelector('[data-not-mode]').onchange=e=>{u.mode=e.target.value;u.selected=null;u.linkStart=null;refresh();};
    panel.querySelectorAll('[data-not-duration]').forEach(b=>b.onclick=()=>{u.duration=b.dataset.notDuration;u.triplet=false;if(!selected())u.mode='place';apply();});
    panel.querySelector('[data-not-triplet]').onclick=()=>{u.duration='eighth';u.triplet=!u.triplet;u.dotted=false;if(!selected())u.mode='place';apply();};
    panel.querySelector('[data-not-accidental]').onchange=e=>{u.accidental=e.target.value;apply();};
    panel.querySelector('[data-not-rest]').onchange=e=>{u.rest=e.target.checked;apply();};
    panel.querySelector('[data-not-dot]').onchange=e=>{u.dotted=e.target.checked;apply();};
    const del=panel.querySelector('[data-not-delete]');if(del)del.onclick=()=>edit(()=>{N.remove(v,u.selected);u.selected=null;});
    entry.querySelector('[data-visual-action="undo"]').disabled=!u.history.length&&!v.strokes.length;
    paint();
  }
  const point=e=>{const r=canvas.getBoundingClientRect();return [Math.max(0,Math.min(1200,(e.clientX-r.left)*1200/r.width)),Math.max(0,Math.min(360,(e.clientY-r.top)*360/r.height))];};
  canvas.onpointerdown=e=>{
    if(pointer!==null||e.button>0)return;
    e.preventDefault();pointer=e.pointerId;canvas.setPointerCapture(pointer);api.pending(true);start=clone(v);down=point(e);moved=false;
    if(u.mode==='free'){
      if(v.strokes.length>=2000||v.strokes.reduce((n,s)=>n+s.length,0)>=VC.MAX_POINTS){message('Portée pleine. Ajoute une autre portée.');return;}
      stroke=[down.map(n=>Math.round(n*10)/10)];v.strokes.push(stroke);paint();return;
    }
    const hit=N.hit(v,...down);
    if(u.mode==='select'){
      u.selected=hit?.id||null;
      if(hit){u.duration=hit.duration;u.rest=hit.type==='rest';u.accidental=hit.accidental;u.dotted=hit.dotted;u.triplet=hit.triplet;}
      paint();return;
    }
    if(u.mode==='erase'){
      if(hit)edit(()=>N.remove(v,hit.id));else{
        const index=v.strokes.findIndex(s=>s.some(p=>Math.hypot(p[0]-down[0],p[1]-down[1])<14));
        if(index>=0)edit(()=>v.strokes.splice(index,1));
      }return;
    }
    if(u.mode==='tie'||u.mode==='slur'){
      if(!hit||hit.type!=='note'){message('Touche une note pour choisir la liaison.');return;}
      if(!u.linkStart){u.linkStart=hit.id;paint();message('Touche la seconde note.');}
      else if(u.linkStart===hit.id){u.linkStart=null;paint();}
      else{edit(()=>N.link(v,u.linkStart,hit.id,u.mode,crypto.randomUUID()));u.linkStart=null;paint();}return;
    }
    if(down[0]<140){message('Place la note à droite du chiffrage de mesure.');return;}
    edit(()=>N.replace(v,{id:crypto.randomUUID(),type:u.rest?'rest':'note',...N.snap(...down,v,u),...(u.rest?{step:4}:{}),duration:u.duration,accidental:u.rest?'':u.accidental,dotted:u.dotted,triplet:u.triplet}));
  };
  canvas.onpointermove=e=>{
    if(e.pointerId!==pointer)return;e.preventDefault();const p=point(e);
    if(u.mode==='free'&&stroke){const last=stroke.at(-1);if(Math.hypot(p[0]-last[0],p[1]-last[1])<1.2||v.strokes.reduce((n,s)=>n+s.length,0)>=VC.MAX_POINTS)return;stroke.push(p.map(n=>Math.round(n*10)/10));paint();}
    if(u.mode==='select'&&u.selected&&Math.hypot(p[0]-down[0],p[1]-down[1])>5){
      const old=selected();if(!old)return;
      try{N.replace(v,{...old,...N.snap(...p,v,old),...(old.type==='rest'?{step:4}:{})});moved=true;paint();}catch{/* Keep the last valid position while dragging over occupied beats. */}
    }
  };
  function end(e){
    if(e.pointerId!==pointer)return;pointer=null;api.pending(false);
    if(stroke||moved)remember(start);stroke=null;start=null;refresh();
  }
  canvas.onpointerup=end;canvas.onpointercancel=end;canvas.onlostpointercapture=end;
  panel.onclick=e=>{if(e.target.closest('button')){e.preventDefault();e.stopPropagation();}};
  refresh();
  return {
    undo(){const previous=u.history.pop();if(previous){Object.keys(v).forEach(k=>delete v[k]);Object.assign(v,previous);}else v.strokes.pop();u.selected=null;u.linkStart=null;refresh();},
    clear(){edit(()=>{v.strokes=[];v.events=[];v.links=[];u.selected=null;u.linkStart=null;});},
    setMeter(meter){const previous=v.meter;try{N.validate({...v,meter});edit(()=>v.meter=meter);return true;}catch(e){message('Le passage en '+meter+' dépasserait une mesure. Raccourcis ou déplace les notes concernées.');entry.querySelector('[data-visual-meter]').value=previous;return false;}}
  };
}
g.NotationUI={bind,state};
})(window);
