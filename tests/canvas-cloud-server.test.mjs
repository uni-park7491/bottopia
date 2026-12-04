import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCloudHandlers, tokenHash } from '../lib/canvas/cloud-server.ts';
import { createProject, createNode } from '../lib/canvas/graph.ts';

const user=crypto.randomUUID(), other=crypto.randomUUID(), rev=crypto.randomUUID();
const project={...createProject(),nodes:[createNode('image',1,2)]};
function fixture(options={}) {
  const calls=[];
  const store={
    list: async u=>{calls.push(['list',u]);return []},
    read: async (u,id)=>{calls.push(['read',u,id]);return u===user?{project,revision:rev,updatedAt:project.updatedAt}:{code:'not_found'}},
    put: async (...args)=>{calls.push(['put',...args]);return {project:args[3],revision:rev}},
    delete: async (...args)=>{calls.push(['delete',...args]);return {deleted:true,revision:rev}},
    connections: async (...args)=>{calls.push(['connections',...args]);return []},
    issue: async (...args)=>{calls.push(['issue',...args]);return {id:crypto.randomUUID(),projectId:args[1],label:args[3],expiresAt:'2030-01-01T00:00:00Z'}},
    revoke: async (...args)=>{calls.push(['revoke',...args]);return {revoked:true}},
  };
  return {calls,store,handlers:createCloudHandlers({currentUser:async()=>({id:user}),store:()=>store,guard:async()=>null,...options})};
}
const request=(method='GET',body,headers={})=>new Request('https://bottopia.studio/api/canvas/projects/'+project.id,{method,headers:{'content-type':'application/json',...headers},...(body===undefined?{}:{body:JSON.stringify(body)})});

test('member APIs require actual session and cross-site mutations fail before storage',async()=>{
  const noLogin=fixture({currentUser:async()=>null});
  assert.equal((await noLogin.handlers.list(request())).status,401); assert.equal(noLogin.calls.length,0);
  const f=fixture(); const response=await f.handlers.put(request('PUT',{project,expectedRevision:null},{origin:'https://evil.test'}),project.id);
  assert.equal(response.status,403); assert.equal(f.calls.length,0);
  const denied=fixture({guard:async()=>new Response('',{status:429})});
  assert.equal((await denied.handlers.issue(request('POST',{projectId:project.id,label:'Codex'}))).status,429);
  assert.equal(denied.calls.length,0);
});

test('cloud write validates revisions and strips all local asset/job state before persistence',async()=>{
  const f=fixture(); const local=structuredClone(project); local.nodes[0].assetIds=['private']; local.nodes[0].job={receipt:'secret'};
  const response=await f.handlers.put(request('PUT',{project:local,expectedRevision:null}),project.id);
  assert.equal(response.status,200);
  assert.deepEqual(f.calls[0][4].nodes[0].assetIds,[]); assert.equal(f.calls[0][4].nodes[0].job,undefined);
  assert.equal(f.calls[0][1],user); assert.equal(f.calls[0][3],null);
  for(const body of [{project},{project,expectedRevision:'bad'},{project,expectedRevision:null,restore:false},{project,expectedRevision:null,userId:other}]) {
    assert.equal((await f.handlers.put(request('PUT',body),project.id)).status,400);
  }
  assert.equal(f.calls.length,1);
});

test('other member graph is 404, errors are sanitized and conflict/deletion revisions propagate',async()=>{
  const f=fixture({currentUser:async()=>({id:other})});
  assert.equal((await f.handlers.read(request(),project.id)).status,404);
  f.store.read=async()=>({code:'project_deleted',revision:rev});
  const deleted=await f.handlers.read(request(),project.id); assert.equal(deleted.status,410); assert.equal((await deleted.json()).revision,rev);
  f.store.put=async()=>({code:'version_conflict',revision:rev});
  assert.equal((await f.handlers.put(request('PUT',{project,expectedRevision:rev}),project.id)).status,409);
  f.store.read=async()=>{throw new Error('private-token-or-provider-error')};
  const failed=await f.handlers.read(request(),project.id); assert.equal(failed.status,503); assert.doesNotMatch(await failed.text(),/private-token/);
});

test('MCP credential is random, returned once, hashed at rest, owner-scoped and project filter is validated',async()=>{
  const f=fixture();
  const response=await f.handlers.issue(request('POST',{projectId:project.id,label:' Codex '}));
  assert.equal(response.status,201); assert.equal(response.headers.get('cache-control'),'private, no-store');
  const body=await response.json(); assert.match(body.token,/^boto_mcp_[A-Za-z0-9_-]{43}$/); assert.equal(body.endpoint,'https://bottopia.studio/api/mcp');
  assert.equal(f.calls[0][3],tokenHash(body.token)); assert.notEqual(f.calls[0][3],body.token); assert.equal(f.calls[0][1],user);
  const list=await f.handlers.connections(new Request('https://bottopia.studio/api/canvas/mcp-connections?projectId='+project.id));
  assert.equal(list.status,200); assert.doesNotMatch(await list.text(),new RegExp(body.token)); assert.deepEqual(f.calls[1],['connections',user,project.id]);
  assert.equal((await f.handlers.connections(new Request('https://bottopia.studio/api/canvas/mcp-connections?projectId=bad'))).status,400);
  const id=crypto.randomUUID(); assert.equal((await f.handlers.revoke(request('DELETE'),id)).status,200); assert.deepEqual(f.calls.at(-1),['revoke',user,id]);
});
