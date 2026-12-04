import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { createProject, createNode } from '../lib/canvas/graph.ts';
import { toCloudProject } from '../lib/canvas/cloud-contract.ts';

// Real, ephemeral PostgreSQL: no local/hosted Supabase account or credentials.
test('member migration enforces grants, CAS, tombstones, owner isolation and credential epochs in PostgreSQL', async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key);`);
    await db.exec(await readFile(new URL('../supabase/migrations/20261204023623_member_canvas_mcp.sql', import.meta.url), 'utf8'));
    const user = crypto.randomUUID(), other = crypto.randomUUID();
    await db.query('insert into auth.users values ($1),($2)', [user,other]);
    const graph = toCloudProject({...createProject(),nodes:[createNode('image',1,2)]});
    const otherId = crypto.randomUUID();
    const rpc = async (name, args) => (await db.query(`select public.${name}(${args.map((_,i)=>'$'+(i+1)).join(',')}) as value`, args)).rows[0].value;
    const put = (u, expected, project=graph, restore=false, era=null, connection=null) => rpc('boto_canvas_put',[u,graph.id,expected,project,restore,era,connection]);
    await db.exec('set role service_role');
    const saved = await put(user,null);
    assert.ok(saved.revision); assert.equal(saved.project.id, graph.id);
    assert.equal((await put(user,null)).code, 'version_conflict');
    assert.equal((await rpc('boto_canvas_read',[other,graph.id,null,null])).code,'not_found');
    assert.equal((await rpc('boto_canvas_delete',[other,graph.id,saved.revision])).code,'not_found');
    const token = await rpc('boto_canvas_connection_issue',[user,graph.id,'a'.repeat(64),'Codex']);
    const credential = await rpc('boto_canvas_connection_auth',['a'.repeat(64)]);
    assert.equal(credential.projectId, graph.id);
    assert.equal((await rpc('boto_canvas_read',[user,graph.id,credential.era,token.id])).revision,saved.revision);
    const edited = await put(user,saved.revision,{...graph,title:'MCP edited'},false,credential.era,token.id);
    assert.equal(edited.project.title,'MCP edited'); assert.notEqual(edited.revision,saved.revision);
    assert.equal((await put(user,saved.revision)).code,'version_conflict');
    const revoked = await rpc('boto_canvas_connection_revoke',[user,token.id]); assert.equal(revoked.revoked,true);
    assert.equal(await rpc('boto_canvas_connection_auth',['a'.repeat(64)]),null);
    assert.equal((await put(user,edited.revision,graph,false,credential.era,token.id)).code,'invalid_connection');
    const token2 = await rpc('boto_canvas_connection_issue',[user,graph.id,'b'.repeat(64),'Claude']);
    const credential2 = await rpc('boto_canvas_connection_auth',['b'.repeat(64)]);
    const deleted = await rpc('boto_canvas_delete',[user,graph.id,edited.revision]); assert.equal(deleted.deleted,true);
    assert.equal(await rpc('boto_canvas_connection_auth',['b'.repeat(64)]),null);
    assert.equal((await rpc('boto_canvas_read',[user,graph.id,null,null])).code,'project_deleted');
    assert.equal((await put(user,null)).code,'project_deleted');
    assert.equal((await put(user,deleted.revision)).code,'project_deleted');
    assert.equal((await put(user,edited.revision,graph,true)).code,'version_conflict');
    const restored = await put(user,deleted.revision,graph,true); assert.ok(restored.project);
    assert.notEqual(restored.revision,deleted.revision);
    // Captured credentials cannot survive a delete/restore, even if an earlier HTTP request is still running.
    assert.equal((await put(user,restored.revision,graph,false,credential2.era,token2.id)).code,'invalid_connection');
    assert.equal((await rpc('boto_canvas_read',[user,graph.id,credential2.era,token2.id])).code,'invalid_connection');
    assert.equal(await rpc('boto_canvas_connection_auth',['b'.repeat(64)]),null);
    const token3 = await rpc('boto_canvas_connection_issue',[user,graph.id,'c'.repeat(64),'new']);
    const current = await rpc('boto_canvas_connection_auth',['c'.repeat(64)]);
    assert.notEqual(current.era,credential2.era);
    assert.equal((await rpc('boto_canvas_connection_revoke',[other,token3.id])).code,'not_found');
    assert.equal((await rpc('boto_canvas_read',[user,graph.id,current.era,token3.id])).revision,restored.revision);
    await db.query('update public.boto_canvas_mcp_connections set expires_at=created_at+interval \'1 second\',created_at=now()-interval \'1 day\' where id=$1',[token3.id]);
    // Above UPDATE uses old created_at when computing expires_at, so set expired explicitly while preserving constraint.
    await db.query('update public.boto_canvas_mcp_connections set expires_at=now()-interval \'1 hour\' where id=$1',[token3.id]);
    assert.equal(await rpc('boto_canvas_connection_auth',['c'.repeat(64)]),null);
    assert.equal((await put(user,restored.revision,graph,false,current.era,token3.id)).code,'invalid_connection');
    // Same project UUID can exist privately for another member without exposing either graph.
    const otherGraph={...graph,id:otherId}; const otherSaved=await rpc('boto_canvas_put',[other,otherId,null,otherGraph,false,null,null]);
    assert.ok(otherSaved.project); assert.equal((await rpc('boto_canvas_read',[user,otherId,null,null])).code,'not_found');
    await db.exec('reset role');
    const rls = (await db.query("select relname,relrowsecurity from pg_class where relname in ('boto_canvas_projects','boto_canvas_mcp_connections')")).rows;
    assert.equal(rls.length,2); assert.ok(rls.every(row=>row.relrowsecurity));
    for (const role of ['anon','authenticated']) {
      await db.exec(`set role ${role}`);
      await assert.rejects(db.query('select * from public.boto_canvas_projects'),/permission denied/);
      await assert.rejects(db.query('select * from public.boto_canvas_mcp_connections'),/permission denied/);
      await assert.rejects(rpc('boto_canvas_put',[user,graph.id,restored.revision,graph,false,null,null]),/permission denied/);
      await db.exec('reset role');
    }
  } finally { await db.close(); }
});
