import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerCanvasSiteTools } from '../app/tools/canvas/canvas-webmcp.ts';
import { createNode, createProject } from '../lib/canvas/graph.ts';
import { applyCanvasAgentPlan } from '../lib/canvas/agent-plan.ts';
import { commitCanvasEdit } from '../lib/canvas/edit.ts';
import { MODELS } from '../lib/canvas/models.ts';

test('site tools edit only the active canvas revision and stop when access is revoked', async t => {
  const registered = new Map();
  const previousDocument = globalThis.document;
  globalThis.document = { modelContext: { registerTool(tool) { registered.set(tool.name, tool); } } };
  t.after(() => {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  });

  const controller = new AbortController();
  const node = createNode('text', 10, 10);
  let project = { ...createProject(), nodes: [{ ...node, title: '장면', assetIds: ['local-secret-asset'] }] };
  let writes = 0;
  await registerCanvasSiteTools(project.id, controller.signal, () => ({ project, selectedIds: [node.id] }), plan => {
    const edit = applyCanvasAgentPlan(project, plan, MODELS);
    project = commitCanvasEdit(project, edit.project);
    writes++;
    return { project, addedNodeIds: edit.addedNodeIds };
  });
  const read = registered.get('bottopia_canvas_read').execute;
  const edit = registered.get('bottopia_canvas_edit').execute;
  const snapshot = await read({});
  assert.equal(snapshot.nodes[0].hasMedia, true);
  assert.ok(!JSON.stringify(snapshot).includes('local-secret-asset'));
  assert.equal(registered.get('bottopia_canvas_edit').annotations.readOnlyHint, false);
  const request = { version: snapshot.updatedAt, nodes: [], updates: [{ ref: node.id, title: '오프닝' }], edges: [] };
  const changed = await edit(request);
  assert.deepEqual(changed.updatedNodeIds, [node.id]);
  assert.equal(project.nodes[0].title, '오프닝');
  assert.deepEqual(project.nodes[0].assetIds, ['local-secret-asset']);
  await assert.rejects(edit(request), /변경되었습니다/);
  await assert.rejects(edit({ ...request, version: changed.updatedAt, generate: [node.id] }), /지원하지 않는/);
  assert.equal(writes, 1);
  controller.abort();
  await assert.rejects(read({}), { name: 'AbortError' });
  await assert.rejects(edit({ ...request, version: changed.updatedAt }), { name: 'AbortError' });
  assert.equal(writes, 1);
});
