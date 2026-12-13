const test=require('node:test'),assert=require('node:assert/strict'),N=require('../notation-core.js'),VC=require('../visuals-core.js'),C=require('../core.js'),fs=require('node:fs'),vm=require('node:vm');
const box={window:{}};vm.runInNewContext(fs.readFileSync(require.resolve('../program.js'),'utf8'),box);const P=box.window.PROGRAM.plans;
const staff=(extra={})=>({id:'score',kind:'staff',name:'Ma variation',meter:'4/4',strokes:[],...extra});
const note=(id,extra={})=>({id,type:'note',bar:0,tick:0,step:2,duration:'quarter',accidental:'',dotted:false,triplet:false,...extra});
test('both metres support their actual beat count, dotted rhythms, and eighth-note triplets',()=>{
  assert.equal(N.duration(note('x',{duration:'half',dotted:true}),staff()),36);
  assert.equal(N.duration(note('x',{duration:'eighth',triplet:true}),staff()),4);
  const v=staff({meter:'3/4',events:[note('a',{duration:'half',dotted:true})]});N.validate(v);
  assert.throws(()=>N.validate(staff({...v,events:[note('a',{duration:'whole'})]})));
  assert.equal(N.duration(note('r',{type:'rest',duration:'whole'}),v),36);
});
test('placement and dragging snap to staff pitches and the selected rhythmic subdivision',()=>{
  const v=staff();for(const e of [note('q',{tick:12,step:5}),note('t',{bar:2,tick:8,triplet:true,duration:'eighth'})]){const p=N.position(e,v);assert.deepEqual(N.snap(p.x,p.y,v,e),{bar:e.bar,tick:e.tick,step:e.step});}
  assert.equal(N.snap(500,500,v).step,-4);assert.equal(N.snap(900,-30,v).step,14);
});
test('overlapping or overfull notes fail without changing the existing score',()=>{
  const v=staff({events:[note('a')]});assert.throws(()=>N.replace(v,note('b',{tick:6})));assert.equal(v.events.length,1);
  assert.throws(()=>N.replace(v,note('b',{tick:42})));assert.equal(v.events.length,1);
  N.replace(v,note('a',{step:5}));assert.equal(v.events[0].step,5);
});
test('three eighth-note triplets occupy one beat, and cannot be dotted or mixed with a conflicting note',()=>{
  const v=staff({events:[0,4,8].map((tick,i)=>note('t'+i,{tick,duration:'eighth',triplet:true}))});VC.validate([v]);assert.equal(v.events.reduce((s,e)=>s+N.duration(e,v),0),12);
  assert.throws(()=>N.replace(v,note('x',{tick:6,duration:'eighth'})));assert.throws(()=>N.validate(staff({events:[note('x',{triplet:true,duration:'eighth',dotted:true})]})));
});
test('ties require consecutive identical pitches, while phrase slurs can span different pitches and barlines',()=>{
  const v=staff({events:[note('a',{tick:36}),note('b',{bar:1}),note('c',{bar:1,tick:12,step:4})]});N.link(v,'b','a','tie','tie-1');assert.equal(v.links[0].from,'a');
  assert.throws(()=>N.link(v,'b','c','tie','tie-2'));N.link(v,'a','c','slur','slur-1');assert.equal(v.links.length,2);
  N.link(v,'a','b','tie','remove');assert.equal(v.links.length,1);N.remove(v,'c');assert.equal(v.links.length,0);
});
test('notes, rests, accidentals and links survive backup validation and merging alongside handwritten scores',()=>{
  const v=staff({strokes:[[[150,100],[180,120]]],events:[note('a',{accidental:'sharp'}),note('b',{tick:12,accidental:'sharp'})]});N.link(v,'a','b','tie','tie-1');
  const s=C.blank();s.variations=[{id:'variation',plan:'major-01',level:0,visuals:[v]}];const restored=C.validate(JSON.parse(JSON.stringify(s)),P);assert.deepEqual(restored.variations[0].visuals[0],v);
  const merged=C.merge(C.blank(),restored);assert.deepEqual(merged.variations[0].visuals[0].links,v.links);VC.validate([staff()]);
});
test('corrupt notation, references and accidental values are rejected during backup validation',()=>{
  for(const extra of [{step:Infinity},{bar:4},{tick:-1},{accidental:'<script>'},{duration:'unknown'}])assert.throws(()=>VC.validate([staff({events:[note('x',extra)]})]));
  assert.throws(()=>VC.validate([staff({events:[note('a')],links:[{id:'bad',from:'a',to:'missing',type:'tie'}]})]));
});

test('ties preserve accidentals across a barline and reject an explicit pitch change',()=>{
 const v=staff({events:[note('a',{tick:36,accidental:'sharp'}),note('b',{bar:1})]});N.link(v,'a','b','tie','tie-1');N.validate(v);
 assert.throws(()=>N.replace(v,note('b',{bar:1,accidental:'natural'})));
 const other=staff({events:[note('c'),note('d',{tick:12,accidental:'sharp'})]});assert.throws(()=>N.link(other,'c','d','tie','wrong'));
});
test('existing symbolic scores gain space without rewriting pitches, rhythm or handwritten coordinates',()=>{
 const v=staff({strokes:[[[150,100],[1170,120],[1200,120]]],events:[note('a',{duration:'eighth'}),note('b',{tick:6,duration:'eighth'})]});
 const old=JSON.stringify(v);assert.equal(N.width(v),2400);assert.ok(N.position(v.events[1],v).x-N.position(v.events[0],v).x>60);assert.equal(JSON.stringify(v),old);
 for(const x of [0,140,150,650,1170,1200])assert.ok(Math.abs(N.legacyX(N.displayX(x,v),v)-x)<.00001);
 assert.equal(N.width(staff()),1200);
});
test('moving an eighth note in a full bar can exchange two equal durations instead of deleting a note',()=>{
 const v=staff({events:Array.from({length:8},(_,i)=>note('n'+i,{tick:i*6,step:i,duration:'eighth'}))});
 N.move(v,'n0',{bar:0,tick:6,step:0});assert.equal(v.events.find(e=>e.id==='n0').tick,6);assert.equal(v.events.find(e=>e.id==='n1').tick,0);assert.equal(v.events.length,8);N.validate(v);
});
test('vertical movement of a tied eighth and quarter keeps both pitches and the tie consistent',()=>{
 const v=staff({events:[note('eighth',{tick:30,duration:'eighth'}),note('quarter',{tick:36})]});N.link(v,'eighth','quarter','tie','tie-1');
 N.move(v,'eighth',{step:5});assert.equal(v.events[0].step,5);assert.equal(v.events[1].step,5);assert.equal(v.links.length,1);N.validate(v);
});
