import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCanvasAgentPlan, buildCanvasAgentContext, parseCanvasAgentContext, parseCanvasAgentPlan } from '../lib/canvas/agent-plan.ts';
import { createNode, createProject } from '../lib/canvas/graph.ts';
import { MODELS, getCanvasModel } from '../lib/canvas/models.ts';

const models = MODELS.map(model => getCanvasModel(model.id, 'sume'));
function fixture() {
  const project = createProject();
  const source = { ...createNode('text', 80, 80), text: '광고 기획', title: '아이디어' };
  project.nodes.push(source);
  const context = buildCanvasAgentContext(project, [source.id]);
  return { project, source, context };
}
function proposal(f, extra = {}) {
  return { summary: '아이디어를 이미지와 영상으로 연결합니다.', nodes: [
    { ref: 'image_1', kind: 'image', text: '제품 사진', modelId: 'seedream-5-5', resolution: '2K', aspectRatio: '16:9' },
    { ref: 'video_1', kind: 'video', text: '제품 광고', resolution: '720p', durationSeconds: 15 },
  ], updates: [], edges: [{ source: f.source.id, target: 'image_1' }, { source: 'image_1', target: 'video_1' }], generate: ['image_1', 'video_1'], ...extra };
}

test('canvas agent applies a validated proposal atomically while only returning generation targets', () => {
  const f = fixture(), before = JSON.stringify(f.project);
  const plan = parseCanvasAgentPlan(proposal(f), f.context);
  const result = applyCanvasAgentPlan(f.project, plan, models);
  assert.equal(JSON.stringify(f.project), before);
  assert.equal(result.project.nodes.length, 3); assert.equal(result.project.edges.length, 2);
  assert.equal(result.addedNodeIds.length, 2); assert.deepEqual(result.generationNodeIds, result.addedNodeIds);
  assert.ok(result.project.nodes.every(node => node.job === undefined));
  assert.equal(result.project.nodes[1].resolution, '2K'); assert.equal(result.project.nodes[2].durationSeconds, 15);
});

test('canvas agent context contains bounded selected text/settings and never files, URLs or receipts', () => {
  const f = fixture();
  f.source.text = 'x'.repeat(5000); f.source.assetIds = ['private-asset'];
  f.source.job = { receipt: 'secret-receipt', state: 'queued', startedAt: new Date().toISOString() };
  f.project.nodes.push({ ...createNode('text', 500, 80), text: 'unselected private note' });
  const context = buildCanvasAgentContext(f.project, [f.source.id]);
  const encoded = JSON.stringify(context);
  assert.equal(context.nodes.length, 1); assert.equal(context.nodes[0].text.length, 2000);
  assert.equal(context.nodes[0].hasMedia, true); assert.equal(context.nodes[0].active, true);
  for (const secret of ['private-asset', 'secret-receipt', 'unselected private note', 'assetIds']) assert.ok(!encoded.includes(secret));
  assert.deepEqual(parseCanvasAgentContext(context), context);
  assert.throws(() => parseCanvasAgentContext({ ...context, apiKey: 'never accepted' }));
});

test('agent proposals reject arbitrary asset/job fields, duplicate aliases and unknown graph references', () => {
  const f = fixture();
  for (const raw of [
    proposal(f, { nodes: [{ ref: 'bad', kind: 'image', assetIds: ['foreign'] }] }),
    proposal(f, { updates: [{ ref: f.source.id, job: { receipt: 'foreign' } }] }),
    proposal(f, { nodes: [{ ref: f.source.id, kind: 'image' }] }),
    proposal(f, { edges: [{ source: 'unknown', target: 'video_1' }] }),
    proposal(f, { generate: ['image_1', 'image_1'] }),
    proposal(f, { nodes: [{ ref: '__proto__', kind: 'image' }] }),
  ]) assert.throws(() => parseCanvasAgentPlan(raw, f.context));
});

test('a selected node stays in the context when it has more than sixteen incoming nodes', () => {
  const f = fixture();
  for (let i = 0; i < 20; i++) {
    const parent = createNode('text', 80 + i * 10, 300);
    f.project.nodes.push(parent); f.project.edges.push({ id: 'parent-' + i, source: parent.id, target: f.source.id });
  }
  const context = buildCanvasAgentContext(f.project, [f.source.id]);
  assert.equal(context.nodes.length, 16); assert.deepEqual(context.selectedIds, [f.source.id]);
  assert.ok(context.nodes.some(node => node.id === f.source.id));
});

test('a stale plan or a cycle cannot partially change an existing project', () => {
  const f = fixture(), before = JSON.stringify(f.project);
  const plan = parseCanvasAgentPlan(proposal(f), f.context);
  assert.throws(() => applyCanvasAgentPlan({ ...f.project, updatedAt: 'newer' }, plan, models), /캔버스가 바뀌었/);
  const cyclic = parseCanvasAgentPlan(proposal(f, { edges: [{ source: 'image_1', target: 'video_1' }, { source: 'video_1', target: 'image_1' }] }), f.context);
  assert.throws(() => applyCanvasAgentPlan(f.project, cyclic, models));
  assert.equal(JSON.stringify(f.project), before);
});

test('agent edits cannot alter active jobs or select unsupported model/resolution combinations', () => {
  const f = fixture();
  f.source.job = { receipt: 'owned', state: 'running', startedAt: new Date().toISOString() };
  const editing = parseCanvasAgentPlan(proposal(f, { updates: [{ ref: f.source.id, text: 'changed' }] }), f.context);
  assert.throws(() => applyCanvasAgentPlan(f.project, editing, models), /진행 중/);
  const wrong = parseCanvasAgentPlan(proposal(f, { nodes: [{ ref: 'image_1', kind: 'image', modelId: 'seedream-5-5', resolution: '4K' }], edges: [], generate: [] }), f.context);
  assert.throws(() => applyCanvasAgentPlan(f.project, wrong, models), /지원 범위/);
  const textGeneration = parseCanvasAgentPlan(proposal(f, { nodes: [], edges: [], generate: [f.source.id] }), f.context);
  assert.throws(() => applyCanvasAgentPlan(f.project, textGeneration, models));
});

test('agent proposals cannot exceed four generation targets or add an unsupported action', () => {
  const f = fixture();
  assert.throws(() => parseCanvasAgentPlan(proposal(f, { generate: ['a', 'b', 'c', 'd', 'e'] }), f.context));
  assert.throws(() => parseCanvasAgentPlan({ ...proposal(f), shell: 'no commands' }, f.context));
  assert.throws(() => parseCanvasAgentPlan({ ...proposal(f), delete: [f.source.id] }, f.context));
});
