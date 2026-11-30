import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { applyCanvasAgentPlan, buildCanvasAgentContext, parseCanvasAgentPlan } from '../lib/canvas/agent-plan.ts';
import { createNode, createProject } from '../lib/canvas/graph.ts';
import { MODELS, getCanvasModel } from '../lib/canvas/models.ts';
import { CanvasSaveConflictError } from '../app/tools/canvas/canvas-store.ts';
import { collectInputs } from '../lib/canvas/graph.ts';
import { quoteCredits } from '../lib/credits/pricing.ts';

// Execute the actual integration boundary, including its commit/state behavior.
const source = ts.createSourceFile('CanvasWorkspace.tsx', readFileSync(new URL('../app/tools/canvas/CanvasWorkspace.tsx', import.meta.url), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
let node, generateNode;
function visit(item) {
  if (ts.isFunctionDeclaration(item) && item.name?.text === 'applyAgentPlan') node = item;
  if (ts.isFunctionDeclaration(item) && item.name?.text === 'generatePreparedTargets') generateNode = item;
  ts.forEachChild(item, visit);
}
visit(source); assert.ok(node);
const code = ts.transpileModule(`(${node.getText(source)})`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;

function fixture() {
  const project = createProject(); project.nodes = [{ ...createNode('text', 0, 0), text: 'idea' }];
  const models = MODELS.map(model => ({ ...getCanvasModel(model.id, 'sume'), connected: true, canGenerate: true }));
  const context = buildCanvasAgentContext(project, []);
  const plan = parseCanvasAgentPlan({ summary: 'prepare an image', nodes: [{ ref: 'image', kind: 'image', modelId: 'seedream-5-5', resolution: '2K', aspectRatio: '16:9', text: 'image idea' }], updates: [], edges: [{ source: project.nodes[0].id, target: 'image' }], generate: ['image'] }, context);
  const state = { commits: [], selected: [], preparation: null, open: true, message: '' };
  const deps = {
    projectRef: { current: project }, ownerRef: { current: 'member' }, memberId: 'member', busyRef: { current: null }, storageConflicts: { current: new Set() }, CanvasSaveConflictError, applyCanvasAgentPlan, models,
    commit(edit) { state.commits.push(deps.projectRef.current); deps.projectRef.current = { ...edit(deps.projectRef.current), updatedAt: 'committed-state' }; },
    setSelected(value) { state.selected = value; }, setPreparedTargets(value) { state.preparation = value; }, setAgentOpen(value) { state.open = value; }, setMessage(value) { state.message = value; },
  };
  const apply = new Function(...Object.keys(deps), `return ${code}`)(...Object.values(deps));
  return { project, plan, state, deps, apply };
}

test('agent graph application is one undoable commit and does not start generation', () => {
  const f = fixture(), before = JSON.stringify(f.project);
  f.apply(f.plan, false);
  assert.equal(f.state.commits.length, 1); assert.equal(f.state.commits[0], f.project);
  assert.equal(JSON.stringify(f.project), before);
  assert.equal(f.deps.projectRef.current.nodes.length, 2); assert.equal(f.deps.projectRef.current.edges.length, 1);
  assert.equal(f.state.preparation, null); assert.equal(f.state.open, false);
  assert.ok(f.deps.projectRef.current.nodes.every(node => !node.job));
});

function generationFixture({ count = 1, accepted = true } = {}) {
  assert.ok(generateNode);
  const project = createProject();
  project.nodes = Array.from({ length: count }, (_, i) => ({ ...createNode('image', i * 400, 80), modelId: 'seedream-5-5', resolution: '2K', aspectRatio: '16:9', text: 'reviewed image description' }));
  const state = { preparation: { projectId: project.id, updatedAt: project.updatedAt, nodeIds: project.nodes.map(node => node.id) }, submitted: [], confirms: [], selected: [], message: '' };
  const deps = {
    preparedTargets: state.preparation, projectRef: { current: project }, busyRef: { current: null },
    creditBalance: { available: 100, activeCount: 0, pricingConfigured: true }, creditError: false,
    assetsRef: { current: [] }, models: MODELS.map(model => ({ ...getCanvasModel(model.id, 'sume'), canGenerate: true })),
    collectInputs, quoteCredits, activeJob: node => Boolean(node.job && !['failed', 'succeeded'].includes(node.job.state)),
    window: { confirm: message => { state.confirms.push(message); return accepted; } },
    setPreparedTargets: value => { state.preparation = value; }, setSelected: value => { state.selected = value; }, setMessage: value => { state.message = value; }, errorMessage: error => error.message,
    run: async (id, confirmCredits) => { state.submitted.push({ id, confirmCredits }); return true; },
  };
  const compiled = ts.transpileModule(`(${generateNode.getText(source)})`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const generate = new Function(...Object.keys(deps), `return ${compiled}`)(...Object.values(deps));
  return { project, state, deps, generate };
}

test('prepared generation reviews all credits once and submits at most four existing generator calls', async () => {
  const f = generationFixture({ count: 4 });
  await f.generate();
  assert.equal(f.state.confirms.length, 1); assert.match(f.state.confirms[0], /4개 생성.*4크레딧/);
  assert.deepEqual(f.state.submitted, f.project.nodes.map(node => ({ id: node.id, confirmCredits: false })));
  assert.equal(f.state.preparation, null);
});

test('cancelled preparation never enters the generator', async () => {
  const f = generationFixture({ accepted: false }); await f.generate();
  assert.equal(f.state.confirms.length, 1); assert.deepEqual(f.state.submitted, []); assert.ok(f.state.preparation);
});

test('stale, over-limit, busy, unpriced or insufficient-credit preparations never reach confirmation or generation', async () => {
  for (const mode of ['stale', 'over-limit', 'active-limit', 'busy', 'pricing', 'balance']) {
    const f = generationFixture({ count: mode === 'over-limit' ? 5 : 1 });
    if (mode === 'stale') f.deps.preparedTargets.updatedAt = 'old-revision';
    if (mode === 'active-limit') f.deps.creditBalance.activeCount = 4;
    if (mode === 'busy') f.deps.busyRef.current = 'existing-task';
    if (mode === 'pricing') f.deps.creditBalance.pricingConfigured = false;
    if (mode === 'balance') f.deps.creditBalance.available = 0;
    await f.generate();
    assert.deepEqual(f.state.submitted, []); assert.deepEqual(f.state.confirms, []);
  }
});

test('unready generated references are blocked before any paid generation starts', async () => {
  const f = generationFixture({ count: 2 });
  f.project.edges.push({ id: 'pending-input', source: f.project.nodes[0].id, target: f.project.nodes[1].id });
  await f.generate();
  assert.deepEqual(f.state.submitted, []); assert.deepEqual(f.state.confirms, []); assert.match(f.state.message, /참조/);
});

test('generation preparation only records bounded reviewed targets for another explicit confirmation', () => {
  const f = fixture(); f.apply(f.plan, true);
  assert.equal(f.state.commits.length, 1);
  assert.equal(f.state.preparation.nodeIds.length, 1);
  assert.equal(f.state.preparation.projectId, f.project.id); assert.equal(f.state.preparation.updatedAt, 'committed-state');
  assert.ok(f.deps.projectRef.current.nodes.every(node => !node.job));
});

test('stale, conflicting, busy or unpermitted plans cannot partly mutate the graph', () => {
  for (const mode of ['stale', 'conflict', 'busy', 'permission']) {
    const f = fixture();
    if (mode === 'stale') f.plan.updatedAt = 'older';
    if (mode === 'conflict') f.deps.storageConflicts.current.add(`member/${f.project.id}`);
    if (mode === 'busy') f.deps.busyRef.current = 'existing-work';
    if (mode === 'permission') f.deps.models.forEach(model => { model.canGenerate = false; });
    const before = JSON.stringify(f.project);
    assert.throws(() => f.apply(f.plan, true));
    assert.equal(f.state.commits.length, 0); assert.equal(JSON.stringify(f.project), before); assert.equal(f.state.preparation, null);
  }
});
