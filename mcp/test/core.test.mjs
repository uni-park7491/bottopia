import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, chmod, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { createService, readCredential, safeError } from '../src/core.mjs';
import { parseProject } from '../../lib/canvas/graph.ts';

const fakeKey = 'FAKE_MCP_TEST_CREDENTIAL_ONLY';
const auth = key => ({ key, owner: createHash('sha256').update('bottopia-mcp/sume-owner/v1\0'+key).digest('hex') });
const input = { modelId: 'seedream-5-5', prompt: 'A safe five character image prompt', resolution: '2K', aspectRatio: '16:9', references: [] };
const fixture = async (t, extras = {}) => {
  const dataDir = await mkdtemp(join(tmpdir(), 'bottopia-mcp-test-'));
  t.after(() => rm(dataDir, { recursive:true, force:true }));
  return createService({ dataDir, env:{}, credential:async()=>auth(fakeKey), fetcher:async()=>{throw Error('UNEXPECTED_NETWORK');}, ...extras });
};
const reply = data => new Response(JSON.stringify({ data }), { status:200,headers:{'content-type':'application/json'} });
const accepted = () => reply({ request_id:'task_mcp_1', job_id:'task_mcp_1', job:{id:'task_mcp_1',model:'seedream-5.5',type:'image_generation',status:'queued'} });

test('offline models/estimate/project workflow never accesses credentials or network', async t => {
  const service = await fixture(t,{credential:async()=>{throw Error('PRIVATE_VALUE_MUST_NOT_BE_READ');}});
  assert.equal(service.models().generationEnabled,false);
  assert.equal(service.models().models.every(m=>m.providerId==='sume'),true);
  assert.equal(service.estimate(input).estimate.amount,.035);
  assert.equal((await service.connectionStatus()).remoteChecked,false);
  const p=await service.projectCreate({title:'Portable test',nodes:[{kind:'text',text:'A scene'},{kind:'image'}],connections:[{source:0,target:1}]});
  assert.equal((await service.projectList()).projects.length,1);
  const exported=await service.projectExport({projectId:p.projectId});
  const graph=parseProject(exported.json);
  assert.equal(graph.nodes.length,2);assert.equal(graph.edges.length,1);assert.equal(exported.liveBrowserSync,false);
  assert.equal((await readFile(exported.path,'utf8')).includes('Portable test'),true);
  await assert.rejects(service.projectRead({projectId:'../../private'}),/project ID/);
});

test('private credential reader uses only exact field/env; permissions and errors disclose no value',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'bottopia-key-test-'));t.after(()=>rm(dir,{recursive:true,force:true}));
  const path=join(dir,'fake.json');await writeFile(path,JSON.stringify({SUME_API_KEY:fakeKey}),{mode:0o600});
  assert.equal((await readCredential({},path)).key,fakeKey);
  assert.equal((await readCredential({SUME_API_KEY:fakeKey},'/not/read')).key,fakeKey);
  await chmod(path,0o644);
  if(process.platform!=='win32')await assert.rejects(readCredential({},path),e=>!e.message.includes(fakeKey));
  assert.equal(JSON.stringify(safeError(new Error(fakeKey))).includes(fakeKey),false);
});

test('default paid gate rejects before credential access; preparation makes zero calls and freezes operation IDs',async t=>{
  let calls=0;
  const service=await fixture(t,{fetcher:async()=>{calls++;return accepted();}});
  const id=randomUUID(),prepared=await service.prepare(input,id);
  assert.equal(prepared.generationEnabled,false);assert.equal(calls,0);
  assert.equal((await service.prepare(input,id)).preparationId,prepared.preparationId);
  await assert.rejects(service.prepare({...input,prompt:'different prompt'},id),e=>e.code==='operation_conflict');
  await assert.rejects(service.generate({preparationId:prepared.preparationId,confirm:true}),e=>e.code==='generation_disabled');
  assert.equal(calls,0);
  const noKey=await fixture(t,{credential:async()=>{throw Error(fakeKey);}});
  await assert.rejects(noKey.generate({preparationId:'prep_'+id,confirm:true}),e=>e.code==='generation_disabled');
});

test('one durable operation submits once across duplicate calls and across server instances, receipt is key-bound',async t=>{
  let posts=0;const dataDir=await mkdtemp(join(tmpdir(),'bottopia-job-test-'));t.after(()=>rm(dataDir,{recursive:true,force:true}));
  const fetcher=async(url,opts)=>{assert.equal(opts.redirect,'error');assert.equal(opts.headers.Authorization,'Bearer '+fakeKey);if(opts.method==='POST'){posts++;assert.equal(opts.headers['Idempotency-Key'].startsWith('canvas-'),true);return accepted();}throw Error('Unexpected GET');};
  const options={dataDir,env:{BOTTOPIA_MCP_ALLOW_GENERATION:'true'},credential:async()=>auth(fakeKey),fetcher};
  const one=createService(options),two=createService(options);
  const p=await one.prepare(input,randomUUID());
  const results=await Promise.allSettled([one.generate({preparationId:p.preparationId,confirm:true}),two.generate({preparationId:p.preparationId,confirm:true})]);
  const job=results.find(r=>r.status==='fulfilled').value;
  assert.equal(posts,1);assert.equal(job.state,'queued');assert.equal(JSON.stringify(job).includes('task_mcp_1'),false);
  assert.equal((await two.generate({preparationId:p.preparationId,confirm:true})).receipt,job.receipt);assert.equal(posts,1);
  const foreign=createService({...options,credential:async()=>auth('DIFFERENT_FAKE_KEY')});
  await assert.rejects(foreign.jobStatus({receipt:job.receipt}),e=>e.code==='receipt_owner_mismatch');
});

test('uncertain POST is never automatically retried, and errors never expose upstream secrets',async t=>{
  let posts=0;const service=await fixture(t,{env:{BOTTOPIA_MCP_ALLOW_GENERATION:'true'},fetcher:async()=>{posts++;throw Error(fakeKey);}});
  const p=await service.prepare(input),job=await service.generate({preparationId:p.preparationId,confirm:true});
  assert.equal(job.state,'unknown');assert.equal(posts,1);assert.equal(JSON.stringify(job).includes(fakeKey),false);
  await service.generate({preparationId:p.preparationId,confirm:true});await service.jobStatus({receipt:job.receipt});assert.equal(posts,1);
});

test('unknown prices and unsafe references fail closed without network',async t=>{
  let calls=0;const service=await fixture(t,{env:{BOTTOPIA_MCP_ALLOW_GENERATION:'true'},fetcher:async()=>{calls++;return accepted();}});
  const p=await service.prepare({...input,references:[{kind:'image',url:'https://assets.example.com/ref.png'}]});
  assert.equal(p.estimate.amount,null);await assert.rejects(service.generate({preparationId:p.preparationId,confirm:true}),e=>e.code==='price_unverified');
  for(const url of ['http://assets.example.com/r.png','https://127.0.0.1/r.png','https://localhost/r.png'])assert.throws(()=>service.estimate({...input,references:[{kind:'image',url}]}));
  assert.throws(()=>service.estimate({...input,modelId:'seedance-2-5',resolution:'720p',references:[{kind:'audio',url:'https://assets.example.com/a.mp3',durationSeconds:3,mime:'audio/mpeg'}]}));
  assert.equal(calls,0);
});

test('job status uses fixed GET paths and returns only normalized safe outputs',async t=>{
  const seen=[];let resultRead=0;const service=await fixture(t,{env:{BOTTOPIA_MCP_ALLOW_GENERATION:'true'},fetcher:async(url,opts)=>{
    seen.push([url,opts.method]);if(opts.method==='POST')return accepted();
    if(url.endsWith('/status'))return reply({request_id:'task_mcp_1',job_id:'task_mcp_1',status:'COMPLETED',sume_status:'completed',result_ready:true});
    return reply({request_id:'task_mcp_1',job_id:'task_mcp_1',status:'COMPLETED',job:{id:'task_mcp_1',model:'seedream-5.5',type:'image_generation',status:'completed'},result:{artifacts:[{type:'image',url:'https://media.sume.com/result.png?read='+String(++resultRead),content_type:'image/png'}]}});
  }});
  const p=await service.prepare(input),j=await service.generate({preparationId:p.preparationId,confirm:true});
  const result=await service.jobStatus({receipt:j.receipt});assert.equal(result.state,'succeeded');assert.equal(result.result.outputs[0].url,'https://media.sume.com/result.png?read=1');
  assert.deepEqual(seen.slice(1).map(x=>x[0]),['https://api.sume.com/v1/jobs/task_mcp_1/status','https://api.sume.com/v1/jobs/task_mcp_1/result']);
  const refreshed=await service.jobStatus({receipt:j.receipt});assert.equal(refreshed.result.outputs[0].url,'https://media.sume.com/result.png?read=2');assert.equal(seen.length,5);assert.equal(seen.filter(x=>x[1]==='POST').length,1);
});

test('explicit free connection check exposes only allowed numbers and uses no POST',async t=>{
  const seen=[];const service=await fixture(t,{fetcher:async(url,opts)=>{seen.push([url,opts.method]);return url.endsWith('balance')?reply({balance:1,usage_this_month:0,currency:'USD',auto_topup_setting:null,secret:fakeKey}):reply({limit:4,running:0,queued:0,available:4,secret:fakeKey});}});
  const result=await service.connectionStatus({checkRemote:true});assert.equal(result.balance.balance,1);assert.equal(result.concurrency.limit,4);assert.equal(JSON.stringify(result).includes(fakeKey),false);assert.equal(seen.every(x=>x[1]==='GET'),true);
});
