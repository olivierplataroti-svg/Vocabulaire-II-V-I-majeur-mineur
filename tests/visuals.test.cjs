const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const VC=require('../visuals-core.js'),C=require('../core.js'),L=require('../licks-core.js');
const box={window:{}};vm.runInNewContext(fs.readFileSync(require.resolve('../program.js'),'utf8'),box);const P=box.window.PROGRAM.plans;
const staff=(extra={})=>({id:'drawing-1',kind:'staff',name:'Ma variation',meter:'4/4',strokes:[[[150,140],[170,125],[180,150]]],...extra});
const image={id:'photo-1',kind:'image',name:'Ma photo',assetId:'a'.repeat(64)};
const session=(visuals,extra={})=>({id:'session-1',kind:'method',plan:'major-01',stage:'variation',date:'2026-12-13',key:'C',minutes:10,visuals,updatedAt:'2026-12-13T10:00:00Z',...extra});
test('old backups remain compatible, and photos are export-only rather than duplicated in local state',()=>{
  const s=C.blank();assert.deepEqual(C.validate(s,P).sessions,[]);
  s.sessions=[session([staff(),image])];s.visualAssets={[image.assetId]:{dataUrl:'data:image/jpeg;base64,YQ=='}};
  const restored=C.validate(JSON.parse(JSON.stringify(s)),P);assert.equal(restored.sessions[0].visuals.length,2);assert.equal(restored.visualAssets,undefined);
});
test('newer edited and removed visual supports win backup merges without duplicating sessions or time',()=>{
  const a=C.blank(),b=C.blank();a.sessions=[session([staff(),image])];b.sessions=[session([staff({meter:'3/4'})],{updatedAt:'2026-12-13T11:00:00Z'})];
  const merged=C.merge(a,C.validate(b,P));assert.equal(merged.sessions.length,1);assert.equal(merged.sessions[0].visuals.length,1);assert.equal(merged.sessions[0].visuals[0].meter,'3/4');
  assert.equal(C.merge(merged,a).sessions[0].visuals.length,1);assert.equal(C.stats(merged,P).minutes,10);
});
test('photo assets are deduplicated across a variation, its lick and sessions',()=>{
  const s=C.blank();s.sessions=[session([image])];s.variations=[{id:'variation-1',plan:'major-01',level:0,visuals:[image]}];s.licks=[L.makeLick({id:'lick-1',title:'Variation personnelle',visuals:[image,staff()]})];
  C.validate(s,P);assert.deepEqual(VC.assetIds(s),[image.assetId]);
});
test('unsafe image payloads, duplicate supports and invalid handwriting points fail before import',()=>{
  for(const v of [[staff({meter:'7/8'})],[staff({strokes:[[[Infinity,10]]]})],[staff({strokes:[[[10,-1]]]})],[staff(),staff()], [{...image,assetId:'javascript:alert(1)'}]])assert.throws(()=>VC.validate(v));
  assert.throws(()=>VC.validateAssets({[image.assetId]:{dataUrl:'data:image/svg+xml;base64,YQ=='}}));
  const s=C.blank();s.sessions=[session([staff({strokes:[[[1201,10]]]})])];assert.throws(()=>C.validate(s,P));
});
test('both metres support the complete four-bar drawing surface with bounded backup size',()=>{
  for(const meter of ['4/4','3/4'])VC.validate([staff({meter,strokes:[[[0,0],[1200,360]]]})]);
  assert.throws(()=>VC.validate([staff({strokes:[Array.from({length:VC.MAX_POINTS+1},()=>[10,10])]})]));
});
