import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { createMemberMcpHandler } from '../lib/canvas/member-mcp.ts';
import { tokenHash } from '../lib/canvas/cloud-server.ts';
import { createProject, createNode } from '../lib/canvas/graph.ts';

function fixture() {
  const graph={...createProject(),nodes:[createNode('image',1,2)]};
  const credential={userId:crypto.randomUUID(),projectId:graph.id,connectionId:crypto.randomUUID(),era:crypto.randomUUID()};
  const token='boto_mcp_'+'a'.repeat(43); let active=true, revision=crypto.randomUUID(), saved=graph, writes=0, guards=0, revokeInRead=false;
  const store={
    authenticate:async hash=>active&&hash===tokenHash(token)?credential:null,
    read:async (user,id,c)=>{
      assert.equal(user,credential.userId); assert.equal(id,credential.projectId); assert.deepEqual(c,credential);
      const result=active?{project:saved,revision,updatedAt:saved.updatedAt}:{code:'invalid_connection'};
      if(revokeInRead)active=false;
      return result;
    },
    put:async (user,id,expected,project,restore,c)=>{
      assert.deepEqual(c,credential); assert.equal(restore,false); assert.equal(user,credential.userId); assert.equal(id,credential.projectId);
      if(!active)return {code:'invalid_connection'};
      if(expected!==revision)return {code:'version_conflict',revision};
      writes++; saved=project; revision=crypto.randomUUID(); return {project:saved,revision,updatedAt:saved.updatedAt};
    },
  };
  const handle=createMemberMcpHandler({store:()=>store,guard:async()=>{guards++;return null}});
  return {handle,graph,token,credential,get writes(){return writes},get guards(){return guards},revoke(){active=false},revokeInRead(){revokeInRead=true}};
}
async function connect(f) {
  const client=new Client({name:'test-client',version:'1'},{capabilities:{}});
  const transport=new StreamableHTTPClientTransport(new URL('https://bottopia.studio/api/mcp'),{
    requestInit:{headers:{Authorization:'Bearer '+f.token}},
    fetch:async (input,init)=>f.handle(new Request(input,init)),
  });
  await client.connect(transport); return client;
}

test('official SDK client negotiates member HTTP MCP, reads and persists scoped node edits with CAS',async()=>{
  const f=fixture(); const client=await connect(f);
  try {
    const tools=await client.listTools(); assert.deepEqual(tools.tools.map(t=>t.name).sort(),['boto_canvas_node_patch','boto_canvas_read']);
    assert.equal(tools.tools.find(t=>t.name==='boto_canvas_node_patch').annotations.idempotentHint,false);
    const read=await client.callTool({name:'boto_canvas_read',arguments:{}}); const initial=read.structuredContent;
    assert.equal(initial.project.id,f.graph.id);
    const args={nodeId:f.graph.nodes[0].id,expectedRevision:initial.revision,patch:{text:'written in Claude',resolution:'2K'}};
    const updated=await client.callTool({name:'boto_canvas_node_patch',arguments:args});
    assert.equal(updated.structuredContent.project.nodes[0].text,'written in Claude'); assert.equal(f.writes,1);
    const replay=await client.callTool({name:'boto_canvas_node_patch',arguments:args}); assert.equal(replay.structuredContent.code,'version_conflict'); assert.equal(f.writes,1);
    const reread=await client.callTool({name:'boto_canvas_read',arguments:{projectId:f.graph.id}}); assert.equal(reread.structuredContent.revision,updated.structuredContent.revision);
    const other=await client.callTool({name:'boto_canvas_read',arguments:{projectId:crypto.randomUUID()}}); assert.equal(other.structuredContent.code,'not_found');
    const forbidden=await client.callTool({name:'boto_canvas_node_patch',arguments:{...args,expectedRevision:updated.structuredContent.revision,patch:{assetIds:['exfiltrate']}}});
    assert.equal(forbidden.isError,true); assert.equal(f.writes,1);
  } finally {await client.close()}
});

test('MCP requires project PAT on every request and rejects cross-site browser origins',async()=>{
  const f=fixture();
  const body=JSON.stringify({jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2025-03-26',capabilities:{},clientInfo:{name:'test',version:'1'}}});
  const headers={'Content-Type':'application/json',Accept:'application/json, text/event-stream'};
  assert.equal((await f.handle(new Request('https://bottopia.studio/api/mcp',{method:'POST',headers,body}))).status,401);
  assert.equal((await f.handle(new Request('https://bottopia.studio/api/mcp',{method:'POST',headers:{...headers,Authorization:'Bearer '+f.token,Origin:'https://evil.test'},body}))).status,403);
  const client=await connect(f); f.revoke();
  try {await assert.rejects(client.listTools()); assert.equal(f.writes,0)} finally {await client.close()}
});

test('revocation between read and CAS blocks captured in-flight credential without retry',async()=>{
  const f=fixture(); const client=await connect(f);
  try {
    const initial=(await client.callTool({name:'boto_canvas_read',arguments:{}})).structuredContent;
    f.revokeInRead();
    const result=await client.callTool({name:'boto_canvas_node_patch',arguments:{nodeId:f.graph.nodes[0].id,expectedRevision:initial.revision,patch:{text:'must not persist'}}});
    assert.equal(result.structuredContent.code,'invalid_connection'); assert.equal(f.writes,0);
  } finally {await client.close()}
});
