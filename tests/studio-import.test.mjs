import { readDraft, clearDraft, draftProject } from '../app/tools/canvas/draft.ts';
import { parseProject, collectInputs } from '../lib/canvas/graph.ts';
import assert from 'node:assert/strict';
let value;
globalThis.sessionStorage={getItem:()=>value,removeItem:()=>{value=null}};
function set(draft,ttl=60000){value=JSON.stringify({draft,expires:Date.now()+ttl})}
for(const [kind,modelId,aspectRatio,resolution,durationSeconds] of [
 ['image','seedream-5-5','16:9','2K',5],['image','seedream-5-pro','1:1','1K',5],
 ['image','nano-banana-2-1','4:5','4K',5],['video','seedance-2-5','9:16','720p',30]
]) {
 const draft={kind,modelId,aspectRatio,resolution,durationSeconds,text:'가벼운 빗속으로 달린다.',generateAudio:kind==='video'};set({...draft,id:'forged',job:{state:'running'},assetIds:['x']});
 const safe=readDraft();assert.deepEqual(safe,draft);
 const p=parseProject(JSON.stringify(draftProject(safe,390,710)));
 assert.equal(p.nodes.length,1);assert.deepEqual(collectInputs(p,p.nodes[0].id),{prompt:draft.text,assetIds:[]});
 assert.equal(p.nodes[0].job,undefined);assert.notEqual(p.nodes[0].id,'forged');assert.notEqual(p.id,draftProject(safe,1440,900).id);
 clearDraft();assert.equal(readDraft(),null);
 for(const override of [{text:''},{text:'a'.repeat(21000)},{durationSeconds:0},{resolution:'bad'},{aspectRatio:'x'},{modelId:'bad'}]){set({...draft,...override});assert.equal(readDraft(),null)}
 set(draft,-10);assert.equal(readDraft(),null);console.log('PASS',modelId);
}
