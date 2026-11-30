import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { createNode, createProject, collectInputs } from '../lib/canvas/graph.ts';
import { getCanvasModel, estimateGenerationCost } from '../lib/canvas/models.ts';
import { quoteCredits } from '../lib/credits/pricing.ts';
import { CanvasClientError } from '../app/tools/canvas/canvas-generation.ts';
import { recoverRequestJob } from '../app/tools/canvas/canvas-job-recovery.ts';
import { commitCanvasEdit } from '../lib/canvas/edit.ts';

const source = ts.createSourceFile('CanvasWorkspace.tsx', readFileSync(new URL('../app/tools/canvas/CanvasWorkspace.tsx', import.meta.url), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
let runNode;
function visit(item) {
  if (ts.isFunctionDeclaration(item) && item.name?.text === 'run') runNode = item;
  ts.forEachChild(item, visit);
}
visit(source); assert.ok(runNode);
const compiled = ts.transpileModule(`(${runNode.getText(source)})`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;

function fixture({ failIntentSave = false, certainRejection = false } = {}) {
  const project = createProject();
  const node = { ...createNode('image', 0, 0), modelId: 'seedream-5-5', resolution: '2K', text: 'a reviewed image idea' };
  project.nodes = [node];
  const state = { submissions: 0, cleanups: 0, persisted: [], message: '' };
  const deps = {
    projectRef: { current: project }, selected: [node.id], busyRef: { current: null },
    memberId: 'member', storageConflicts: { current: new Set() },
    models: [{ ...getCanvasModel('seedream-5-5', 'sume', 'sume'), canGenerate: true }],
    activeJob: node => Boolean(node.job && !['failed', 'succeeded'].includes(node.job.state)),
    assetsRef: { current: [] }, creditBalance: { available: 100, activeCount: 0, pricingConfigured: true }, creditError: false,
    collectInputs, estimateGenerationCost, quoteCredits, CanvasClientError, recoverRequestJob,
    undoStack: { current: [] }, setBusy() {}, setSaveState() {}, setMessage(value) { state.message = value; },
    errorMessage: error => error.message, window: { confirm: () => true },
    persist: async snapshot => {
      if (failIntentSave && snapshot.nodes[0].job?.operationId) throw new Error('intent storage unavailable');
      state.persisted.push(structuredClone(snapshot));
    },
    uploadReferences: async () => ({ references: [], assetKeys: ['kept-reference'] }),
    submitGeneration: async input => {
      state.submissions++;
      const saved = state.persisted.at(-1).nodes[0].job;
      assert.equal(saved.operationId, input.operationId);
      assert.equal(saved.state, 'unknown'); assert.equal(saved.receipt, '');
      throw new CanvasClientError(certainRejection ? 'request definitely rejected' : 'connection lost', !certainRejection);
    },
    deleteReferences: async () => { state.cleanups++; }, refreshCredits: async () => {},
    commit(edit) { deps.projectRef.current = commitCanvasEdit(deps.projectRef.current, edit(deps.projectRef.current)); },
  };
  const run = new Function(...Object.keys(deps), `return ${compiled}`)(...Object.values(deps));
  return { deps, state, run, node };
}

test('ambiguous submission retains the active lock and references; another click cannot reserve again', async () => {
  const { deps, state, run, node } = fixture();
  assert.equal(await run(node.id), false);
  assert.equal(state.submissions, 1);
  assert.equal(deps.projectRef.current.nodes[0].job.state, 'unknown');
  assert.deepEqual(deps.projectRef.current.nodes[0].job.assetKeys, ['kept-reference']);
  assert.equal(state.cleanups, 0);
  assert.equal(await run(node.id), false);
  assert.equal(state.submissions, 1);
  // The durable pre-submit snapshot also blocks another call after a tab reload.
  deps.projectRef.current = state.persisted.at(-1);
  assert.equal(await run(node.id), false);
  assert.equal(state.submissions, 1);
});

test('failed durable intent save prevents submission and allows cleanup of unsubmitted references', async () => {
  const { deps, state, run, node } = fixture({ failIntentSave: true });
  assert.equal(await run(node.id), false);
  assert.equal(state.submissions, 0);
  assert.equal(state.cleanups, 1);
  assert.equal(deps.projectRef.current.nodes[0].job.state, 'failed');
  assert.deepEqual(deps.projectRef.current.nodes[0].job.assetKeys, []);
});

test('certain rejection saves the failed checkpoint before returning, so reload does not restore an unknown lock', async () => {
  const { deps, state, run, node } = fixture({ certainRejection: true });
  assert.equal(await run(node.id), false);
  const failed = state.persisted.at(-1);
  assert.equal(failed.nodes[0].job.state, 'failed');
  assert.deepEqual(failed.nodes[0].job.assetKeys, []);
  assert.equal(state.cleanups, 1);
  const originalId = failed.nodes[0].job.operationId;
  deps.projectRef.current = structuredClone(failed);
  assert.equal(await run(node.id), false);
  assert.equal(state.submissions, 2);
  assert.equal(state.persisted.at(-1).nodes[0].job.state, 'failed');
  assert.notEqual(state.persisted.at(-1).nodes[0].job.operationId, originalId);
});
