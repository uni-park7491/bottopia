import test from 'node:test';
import assert from 'node:assert/strict';
import { createNode, createProject } from '../lib/canvas/graph.ts';
import { commitCanvasEdit } from '../lib/canvas/edit.ts';
import { applyCanvasAgentPlan, buildCanvasAgentContext, parseCanvasAgentPlan } from '../lib/canvas/agent-plan.ts';
import { MODELS } from '../lib/canvas/models.ts';

function fixture() {
  const project = createProject();
  project.updatedAt = '2026-12-01T00:00:00.000Z';
  project.nodes = [{ ...createNode('image', 0, 0), job: { receipt: 'owned-job', state: 'queued', startedAt: project.updatedAt } }];
  const plan = parseCanvasAgentPlan({ summary: 'add text', nodes: [{ ref: 'idea', kind: 'text', text: 'new idea' }], updates: [], edges: [], generate: [] }, buildCanvasAgentContext(project, []));
  return { project, plan };
}

test('agent plan survives pan, zoom, minimap navigation and nonterminal job polling', () => {
  const { project, plan } = fixture();
  for (const viewport of [{ x: 100, y: -40, zoom: 1 }, { x: 0, y: 0, zoom: 2 }]) {
    const viewed = commitCanvasEdit(project, { ...project, viewport });
    assert.deepEqual(viewed.viewport, viewport);
    assert.equal(viewed.updatedAt, project.updatedAt);
    assert.equal(applyCanvasAgentPlan(viewed, plan, MODELS).project.nodes.length, 2);
  }
  for (const state of ['queued', 'running', 'unknown']) {
    const polled = commitCanvasEdit(project, { ...project, nodes: project.nodes.map(node => ({ ...node, job: { ...node.job, state, message: 'new progress', pollAfterSeconds: 10, assetKeys: [] } })) });
    assert.equal(polled.nodes[0].job.state, state);
    assert.equal(polled.updatedAt, project.updatedAt);
    assert.equal(applyCanvasAgentPlan(polled, plan, MODELS).project.nodes.length, 2);
  }
});

test('settings, graph, media, layout and terminal changes invalidate the previous plan', () => {
  const { project, plan } = fixture();
  const edits = [
    { ...project, title: 'different title' },
    { ...project, nodes: project.nodes.map(node => ({ ...node, text: 'new prompt' })) },
    { ...project, nodes: project.nodes.map(node => ({ ...node, resolution: '4K' })) },
    { ...project, nodes: project.nodes.map(node => ({ ...node, x: 500 })) },
    { ...project, nodes: project.nodes.map(node => ({ ...node, assetIds: ['new-result'], selectedAssetId: 'new-result' })) },
    { ...project, nodes: [...project.nodes, createNode('text', 100, 100)] },
    ...['succeeded', 'failed'].map(state => ({ ...project, nodes: project.nodes.map(node => ({ ...node, job: { ...node.job, state } })) })),
  ];
  for (const edited of edits) {
    const next = commitCanvasEdit(project, edited, project.updatedAt);
    assert.notEqual(next.updatedAt, project.updatedAt);
    assert.throws(() => applyCanvasAgentPlan(next, plan, MODELS), /캔버스가 바뀌었/);
  }
});

test('same-millisecond edits and undo never revive an older plan revision', () => {
  const { project } = fixture();
  const next = commitCanvasEdit(project, { ...project, title: 'edit' }, project.updatedAt);
  const undone = commitCanvasEdit(next, project, project.updatedAt);
  assert.ok(Date.parse(next.updatedAt) > Date.parse(project.updatedAt));
  assert.ok(Date.parse(undone.updatedAt) > Date.parse(next.updatedAt));
});
