(function(g){'use strict';
const N=g.NotationCore,R=g.NotationRender,VC=g.VisualCore;
const clone=x=>JSON.parse(JSON.stringify(x));
function state(){return {mode:'place',duration:'quarter',rest:false,accidental:'',dotted:false,triplet:false,selected:null,linkStart:null,history:[]};}
function bind(entry,v,u,api){
  const canvas=entry.querySelector('canvas'),panel=entry.querySelector('[data-notation-ui]');
  let pointer=null,start=null,stroke=null,moved=false,down=null,dragId=null,grab=[0,0],scrollStart=0,downClientX=0,gestureMessage='';
  const scroller=entry.querySelector('[data-score-scroll]');
  const paint=()=>api.draw(u),message=api.message;
  function remember(before){u.history.push(before);if(u.history.length>24)u.history.shift();}
  function edit(fn){const before=clone(v);try{fn();VC.validate([v]);remember(before);refresh();return true;}catch(e){Object.keys(v).forEach(k=>delete v[k]);Object.assign(v,before);const e0=selected();if(e0){u.duration=e0.duration;u.rest=e0.type==='rest';u.accidental=e0.accidental;u.dotted=e0.dotted;u.triplet=e0.triplet;}message(e.message);refresh();return false;}}
  function selected(){return (v.events||[]).find(e=>e.id===u.selected);}
  function apply(){if(u.rest&&u.duration==='whole')u.dotted=false;const e=selected();if(e)edit(()=>N.replace(v,{...e,duration:u.duration,type:u.rest?'rest':'note',step:u.rest?4:e.step,accidental:u.rest?'':u.accidental,dotted:u.dotted,triplet:u.triplet}));else refresh();}
  function refresh(){
    entry.querySelector('[data-visual-meter]').value=v.meter;
    if(u.selected&&!selected())u.selected=null;
    const help={place:'Touche un emplacement libre pour ajouter une note. Pour déplacer une note existante, saisis sa tête ou sa hampe.',select:'Touche une note pour la modifier. Fais-la glisser pour changer sa hauteur ou son emplacement.',erase:'Touche une note, un silence ou un trait manuscrit pour le retirer.',tie:'Touche les deux notes à prolonger : même hauteur et durées consécutives. Retouche les deux pour retirer la liaison.',slur:'Touche la première puis la dernière note de la phrase. Retouche les deux pour retirer la liaison.',free:'Écris librement au stylet. Les notes déjà placées restent conservées.',pan:'Fais glisser la portée pour afficher les mesures suivantes, ou utilise les boutons de mesure.'}[u.mode];
    panel.innerHTML=`<div class="notation-shortcuts" role="group" aria-label="Actions sur les notes">${[['place','Placer'],['select','Déplacer'],['tie','Lier deux notes'],['pan','Défiler']].map(([mode,label])=>`<button type="button" class="button secondary compact ${u.mode===mode?'chosen':''}" data-not-tool="${mode}" aria-pressed="${u.mode===mode}">${label}</button>`).join('')}</div><div class="notation-modes"><label>Outil<select data-not-mode>${[['place','Placer des notes'],['select','Sélectionner / déplacer'],['erase','Gomme'],['tie','Liaison de prolongation'],['slur','Liaison de phrase'],['free','Écriture libre'],['pan','Faire défiler la portée']].map(([value,label])=>`<option value="${value}" ${u.mode===value?'selected':''}>${label}</option>`).join('')}</select></label><div class="notation-durations" role="group" aria-label="Durée de la note">${Object.entries(N.LABELS).map(([value,label])=>`<button type="button" class="button secondary compact ${u.duration===value&&!u.triplet?'chosen':''}" aria-pressed="${u.duration===value&&!u.triplet}" data-not-duration="${value}">${R.icon({whole:'whole',half:'half',quarter:'black',eighth:'black'}[value],value)}<span>${label}</span></button>`).join('')}<button type="button" class="button secondary compact ${u.triplet?'chosen':''}" aria-pressed="${u.triplet}" data-not-triplet>Triolet de croches</button></div></div><div class="notation-options"><label>Altération<select data-not-accidental ${u.rest?'disabled':''}>${[['','Aucune'],['sharp','♯ Dièse'],['flat','♭ Bémol'],['natural','♮ Bécarre']].map(([value,label])=>`<option value="${value}" ${u.accidental===value?'selected':''}>${label}</option>`).join('')}</select></label><label class="check"><input type="checkbox" data-not-rest ${u.rest?'checked':''}>Silence</label><label class="check"><input type="checkbox" data-not-dot ${u.dotted?'checked':''} ${u.triplet||u.rest&&u.duration==='whole'?'disabled':''}>Pointée</label>${selected()?'<div class="notation-selection"><span>Déplacer :</span><button type="button" class="button secondary compact" data-not-nudge="up" aria-label="Monter la note">↑</button><button type="button" class="button secondary compact" data-not-nudge="down" aria-label="Descendre la note">↓</button><button type="button" class="button secondary compact" data-not-nudge="left" aria-label="Avancer la note">←</button><button type="button" class="button secondary compact" data-not-nudge="right" aria-label="Retarder la note">→</button><button type="button" class="button secondary compact" data-not-next-tie>Prolonger sur la suivante</button><button type="button" class="button danger compact" data-not-delete>Supprimer la sélection</button></div>':''}</div><p class="hint notation-help">${help}${u.triplet?' Triolet : place trois croches sur un même temps.':''}${selected()?' Sélection : '+(selected().type==='rest'?'silence':N.pitch(selected()))+'.':''}</p><div class="notation-counts">${[0,1,2,3].map(bar=>{const ticks=(v.events||[]).filter(e=>e.bar===bar).reduce((n,e)=>n+N.duration(e,v),0);return `<span>M${bar+1} · ${Number((ticks/12).toFixed(2))}/${N.capacity(v)/12} temps</span>`;}).join('')}</div>`;
    panel.querySelectorAll('[data-not-tool]').forEach(b=>b.onclick=()=>{u.mode=b.dataset.notTool;u.selected=null;u.linkStart=null;refresh();});
    panel.querySelectorAll('[data-not-nudge]').forEach(b=>b.onclick=()=>edit(()=>{const e=selected(),t={bar:e.bar,tick:e.tick,step:e.step},grid=e.triplet?4:6;const direction=b.dataset.notNudge;if(direction==='up'||direction==='down')t.step+=direction==='up'?1:-1;else{let tick=N.absolute(e,v)+(direction==='right'?grid:-grid);if(tick<0||tick>=N.capacity(v)*4)throw Error('La note sortirait de la portée.');t.bar=Math.floor(tick/N.capacity(v));t.tick=tick%N.capacity(v);}N.move(v,e.id,t);}));
    const nextTie=panel.querySelector('[data-not-next-tie]');if(nextTie)nextTie.onclick=()=>edit(()=>{const e=selected(),next=(v.events||[]).filter(n=>n.type==='note'&&N.absolute(n,v)>N.absolute(e,v)).sort((a,b)=>N.absolute(a,v)-N.absolute(b,v))[0];if(!next)throw Error('Ajoute la note suivante avant de créer la liaison.');N.link(v,e.id,next.id,'tie',crypto.randomUUID());message('Liaison de prolongation mise à jour.');});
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
  const point=e=>{const r=canvas.getBoundingClientRect();return [Math.max(0,Math.min(canvas.width,(e.clientX-r.left)*canvas.width/r.width)),Math.max(0,Math.min(360,(e.clientY-r.top)*360/r.height))];};
  canvas.onpointerdown=e=>{
    if(pointer!==null||e.button>0)return;
    e.preventDefault();pointer=e.pointerId;try{canvas.setPointerCapture(pointer);}catch{}api.pending(true);start=clone(v);down=point(e);moved=false;dragId=null;gestureMessage='';scrollStart=scroller.scrollLeft;downClientX=e.clientX;
    if(u.mode==='pan')return;
    if(u.mode==='free'){
      if(v.strokes.length>=2000||v.strokes.reduce((n,s)=>n+s.length,0)>=VC.MAX_POINTS){message('Portée pleine. Ajoute une autre portée.');return;}
      stroke=[[Math.round(N.legacyX(down[0],v)*10)/10,Math.round(down[1]*10)/10]];v.strokes.push(stroke);paint();return;
    }
    const hit=N.hit(v,...down);
    if(u.mode==='select'||u.mode==='place'&&hit){
      u.mode='select';
      u.selected=hit?.id||null;
      if(hit){dragId=hit.id;const pos=N.position(hit,v);grab=[down[0]-pos.x,down[1]-pos.y];u.duration=hit.duration;u.rest=hit.type==='rest';u.accidental=hit.accidental;u.dotted=hit.dotted;u.triplet=hit.triplet;}
      paint();return;
    }
    if(u.mode==='erase'){
      if(hit)edit(()=>N.remove(v,hit.id));else{
        const index=v.strokes.findIndex(s=>s.some(p=>Math.hypot(N.displayX(p[0],v)-down[0],p[1]-down[1])<14));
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
    if(u.mode==='pan'){scroller.scrollLeft=scrollStart-(e.clientX-downClientX);return;}
    if(u.mode==='free'&&stroke){const last=stroke.at(-1),legacy=[N.legacyX(p[0],v),p[1]];if(Math.hypot(legacy[0]-last[0],legacy[1]-last[1])<1.2||v.strokes.reduce((n,s)=>n+s.length,0)>=VC.MAX_POINTS)return;stroke.push(legacy.map(n=>Math.round(n*10)/10));paint();}
    if(u.mode==='select'&&dragId&&Math.hypot(p[0]-down[0],p[1]-down[1])>5){
      const old=start.events.find(e=>e.id===dragId),candidate=clone(start);if(!old)return;
      try{N.move(candidate,dragId,{...N.snap(p[0]-grab[0],p[1]-grab[1],candidate,old),...(old.type==='rest'?{step:4}:{})});Object.assign(v,candidate);moved=true;gestureMessage='Note déplacée.';paint();}catch(e){gestureMessage=e.message;}
    }
  };
  function end(e){
    if(e.pointerId!==pointer)return;pointer=null;api.pending(false);dragId=null;
    if(stroke||moved)remember(start);stroke=null;start=null;refresh();if(gestureMessage)message(gestureMessage);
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
