import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

test('real stdio initialize, tools/list and offline tools/call work without private key or Sume calls',async t=>{
  const data=await mkdtemp(join(tmpdir(),'bottopia-mcp-stdio-'));t.after(()=>rm(data,{recursive:true,force:true}));
  const env={...process.env,SUME_API_KEY:'',BOTTOPIA_MCP_ALLOW_GENERATION:'false',BOTTOPIA_MCP_DATA_DIR:data};
  const transport=new StdioClientTransport({command:process.execPath,args:['--experimental-strip-types',resolve('src/server.mjs')],env,stderr:'pipe'});
  const client=new Client({name:'bottopia-offline-test',version:'1.0.0'});
  t.after(()=>client.close());await client.connect(transport);
  assert.equal(client.getServerVersion().name,'boto-studio');
  assert.equal(client.getServerVersion().title,'Boto Studio');
  const list=await client.listTools();assert.equal(list.tools.length,10);
  const models=await client.callTool({name:'bottopia_models',arguments:{}});assert.equal(models.structuredContent.generationEnabled,false);assert.equal(models.structuredContent.models.length,4);
  const estimate=await client.callTool({name:'bottopia_estimate',arguments:{modelId:'seedream-5-5',prompt:'A real offline estimate',resolution:'2K'}});assert.equal(estimate.structuredContent.estimate.amount,.035);
  const status=await client.callTool({name:'bottopia_connection_status',arguments:{}});assert.equal(status.structuredContent.remoteChecked,false);
  const blocked=await client.callTool({name:'bottopia_generate',arguments:{preparationId:'prep_00000000-0000-4000-8000-000000000000',confirm:true}});assert.equal(blocked.isError,true);assert.equal(blocked.structuredContent.error.code,'generation_disabled');
  const project=await client.callTool({name:'bottopia_project_create',arguments:{title:'Stdio offline project',nodes:[{kind:'text',text:'Scene one'},{kind:'image'}],connections:[{source:0,target:1}]}});
  const exported=await client.callTool({name:'bottopia_project_export',arguments:{projectId:project.structuredContent.projectId}});assert.equal(JSON.parse(exported.structuredContent.json).nodes.length,2);
});
