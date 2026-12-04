import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { CanvasSaveConflictError } from '../app/tools/canvas/canvas-store.ts';

// Exercise the production handler with storage/state doubles, without mounting the
// media-heavy workspace or duplicating the deletion algorithm in this test.
const source = ts.createSourceFile('CanvasWorkspace.tsx', readFileSync(new URL('../app/tools/canvas/CanvasWorkspace.tsx', import.meta.url), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
let handler;
function visit(node) {
  if (ts.isFunctionDeclaration(node) && node.name?.text === 'removeProject') handler = node;
  ts.forEachChild(node, visit);
}
visit(source);
assert.ok(handler, 'CanvasWorkspace must expose its project removal handler');
const compiled = ts.transpileModule(`(${handler.getText(source)})`, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;

function fixture({ remaining = true, missing = false, readError = false, conflict = false, queue = Promise.resolve(), shared = false, cloudError = false } = {}) {
  const current = { id: 'current', nodes: [] };
  const next = { id: 'next', nodes: [] };
  const media = [{ id: 'next-image', kind: 'image' }];
  const stored = new Map([[current.id, current], ...(remaining ? [[next.id, next]] : [])]);
  const state = { project: current, assets: [{ id: 'current-image' }], revision: 'current-revision', projects: [...stored.values()], busy: null, message: '', saveState: 'saved', deleted: [], adopted: [], events: [] };
  const deps = {
    project: current, memberId: 'member', activeJob: () => false,
    cloud: {
      isShared: () => shared,
      sync: async action => { assert.equal(action, 'disable'); state.events.push('unshare'); return !cloudError; },
    },
    busyRef: { current: null }, saveQueue: { current: queue },
    storageRevisions: { current: new Map([['member/current', 'current-revision']]) },
    retiredProjects: { current: new Set() }, storageConflicts: { current: new Set() },
    window: { confirm: () => true }, CanvasSaveConflictError,
    setBusy: value => { state.busy = value; },
    setMessage: value => { state.message = value; },
    setSaveState: value => { state.saveState = value; },
    errorMessage: error => error.message,
    listProjects: async () => { state.events.push('list'); return [...stored.values()]; },
    loadProjectSnapshot: async () => {
      state.events.push('snapshot');
      if (readError) throw new Error('storage read failed');
      return missing ? null : { project: next, revision: 'next-revision' };
    },
    loadAssets: async () => { state.events.push('assets'); return media; },
    deleteProject: async (memberId, id, revision) => {
      state.events.push('delete');
      assert.equal(memberId, 'member'); assert.equal(id, current.id); assert.equal(revision, 'current-revision');
      if (conflict) throw new CanvasSaveConflictError();
      stored.delete(id); state.deleted.push(id);
    },
    setProjects: projects => { state.projects = projects; },
    createProject: () => ({ id: 'new-draft', nodes: [] }),
    adopt: (project, assets, revision) => {
      state.events.push('adopt'); state.project = project; state.assets = assets; state.revision = revision;
      state.adopted.push(project.id);
    },
  };
  const remove = new Function(...Object.keys(deps), `return ${compiled}`)(...Object.values(deps));
  return { remove, state, deps, stored, current, next, media };
}

test('project removal waits for pending saves, then preloads and adopts the remaining snapshot and media', async () => {
  let finishSave;
  const queue = new Promise(resolve => { finishSave = resolve; });
  const { remove, state, deps, stored, next, media } = fixture({ queue });
  const removal = remove();
  await Promise.resolve();
  assert.deepEqual(state.events, []);
  finishSave();
  await removal;
  assert.deepEqual(state.events, ['list', 'snapshot', 'assets', 'delete', 'adopt']);
  assert.deepEqual(state.deleted, ['current']);
  assert.equal(stored.has('current'), false);
  assert.equal(state.project, next); assert.equal(state.assets, media); assert.equal(state.revision, 'next-revision');
  assert.deepEqual(state.projects, [next]);
  assert.equal(deps.retiredProjects.current.has('member/current'), true);
  assert.equal(state.busy, null); assert.equal(deps.busyRef.current, null);
});

test('a storage read failure preserves the current project and media before deletion', async () => {
  const { remove, state, deps, stored, current } = fixture({ readError: true });
  const assets = state.assets;
  await remove();
  assert.deepEqual(state.deleted, []); assert.deepEqual(state.adopted, []);
  assert.equal(stored.get('current'), current); assert.equal(state.project, current); assert.equal(state.assets, assets);
  assert.equal(deps.retiredProjects.current.size, 0);
  assert.equal(state.message, 'storage read failed');
  assert.equal(state.busy, null); assert.equal(deps.busyRef.current, null);
});

test('a compare-and-swap conflict preserves the current project and reports conflict state', async () => {
  const { remove, state, deps, stored, current } = fixture({ conflict: true });
  await remove();
  assert.deepEqual(state.deleted, []); assert.deepEqual(state.adopted, []);
  assert.equal(stored.get('current'), current); assert.equal(state.project, current);
  assert.equal(deps.retiredProjects.current.size, 0);
  assert.equal(deps.storageConflicts.current.has('member/current'), true); assert.equal(state.saveState, 'conflict');
  assert.equal(state.busy, null); assert.equal(deps.busyRef.current, null);
});

test('deleting the last stored project creates a new empty draft after successful deletion', async () => {
  const { remove, state, deps, stored } = fixture({ remaining: false });
  await remove();
  assert.deepEqual(state.events, ['list', 'delete', 'adopt']);
  assert.deepEqual(state.deleted, ['current']); assert.equal(stored.size, 0);
  assert.equal(state.project.id, 'new-draft'); assert.deepEqual(state.assets, []); assert.equal(state.revision, null);
  assert.deepEqual(state.projects, []); assert.equal(deps.retiredProjects.current.has('member/current'), true);
});

test('a listed remaining project with no snapshot aborts deletion and preserves the current work', async () => {
  const { remove, state, deps, stored, current } = fixture({ missing: true });
  const projects = state.projects, assets = state.assets;
  await remove();
  assert.deepEqual(state.deleted, []); assert.deepEqual(state.adopted, []);
  assert.equal(state.events.includes('delete'), false);
  assert.equal(stored.get('current'), current); assert.equal(state.project, current);
  assert.equal(state.projects, projects); assert.equal(state.assets, assets); assert.equal(state.revision, 'current-revision');
  assert.equal(deps.retiredProjects.current.size, 0); assert.equal(deps.storageConflicts.current.size, 0);
  assert.ok(state.message.length > 0);
  assert.equal(state.busy, null); assert.equal(deps.busyRef.current, null);
});

test('sharing must be revoked before deleting a shared local project', async () => {
  const blocked = fixture({ shared: true, cloudError: true });
  await blocked.remove();
  assert.deepEqual(blocked.state.events, ['list', 'snapshot', 'assets', 'unshare']);
  assert.equal(blocked.stored.get('current'), blocked.current);
  const removable = fixture({ shared: true });
  await removable.remove();
  assert.deepEqual(removable.state.events, ['list', 'snapshot', 'assets', 'unshare', 'delete', 'adopt']);
});
