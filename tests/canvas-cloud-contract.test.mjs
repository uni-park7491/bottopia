import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createProject, createNode, connectNodes } from '../lib/canvas/graph.ts';
import { toCloudProject, patchCloudNode } from '../lib/canvas/cloud-contract.ts';

test('cloud graph projection excludes media, receipts, arbitrary fields and viewport', () => {
  const source = createProject(); source.nodes = [createNode('image', 1, 2)];
  Object.assign(source.nodes[0], { assetIds: ['private-asset'], selectedAssetId: 'private-asset', job: { receipt: 'private-receipt' }, remoteUrl: 'https://private.test/file' });
  source.viewport = { x: 999, y: 999, zoom: 2 }; source.token = 'secret';
  const cloud = toCloudProject(source);
  assert.deepEqual(cloud.nodes[0].assetIds, []);
  assert.equal(cloud.nodes[0].job, undefined); assert.equal(cloud.nodes[0].selectedAssetId, undefined);
  assert.equal(cloud.token, undefined); assert.equal(cloud.nodes[0].remoteUrl, undefined);
  assert.deepEqual(cloud.viewport, { x: 40, y: 40, zoom: 1 });
  assert.equal(source.nodes[0].assetIds[0], 'private-asset');
});

test('node patches preserve identity and reject media or invalid model settings', () => {
  const source = createProject(); source.nodes = [createNode('image', 1, 2)]; const id = source.nodes[0].id;
  const result = patchCloudNode(source, id, { text: 'changed', resolution: '2K' });
  assert.equal(result.nodes[0].text, 'changed'); assert.equal(source.nodes[0].text, '');
  for (const patch of [{id:'new'}, {kind:'video'}, {job:{}}, {assetIds:[]}, {resolution:'4K'}, {modelId:'seedance-2-5'}, {x:Infinity}]) assert.throws(() => patchCloudNode(source,id,patch));
  assert.throws(() => patchCloudNode(source,'missing',{text:'x'}));
});

test('cloud graph reuses graph cycle, size and duplicate validators', () => {
  const source = createProject(); source.nodes = [createNode('image',1,2), createNode('image',3,4)];
  const graph = connectNodes(source,source.nodes[0].id,source.nodes[1].id);
  graph.edges.push({id:'reverse',source:source.nodes[1].id,target:source.nodes[0].id});
  assert.throws(() => toCloudProject(graph), /순환/);
  assert.throws(() => toCloudProject({...source,nodes:[source.nodes[0],source.nodes[0]]}), /중복/);
});
