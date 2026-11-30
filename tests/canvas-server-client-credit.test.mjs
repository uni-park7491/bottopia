import test from 'node:test';
import assert from 'node:assert/strict';
import { CanvasClientError, submitGeneration } from '../app/tools/canvas/canvas-generation.ts';

test('pricing preflight cannot mark an unsubmitted request as uncertain', async () => {
  await assert.rejects(submitGeneration({}, async () => Response.json({ code: 'pricing_not_ready', error: 'pricing disabled' }, { status: 503 })), error => error instanceof CanvasClientError && !error.uncertain);
});

test('a pending or conflicting existing intent retains references even on a 409 response', async () => {
  for (const code of ['operation_pending', 'idempotency_conflict']) {
    await assert.rejects(submitGeneration({}, async () => Response.json({ code, error: 'do not retry' }, { status: 409 })), error => error instanceof CanvasClientError && error.uncertain);
  }
});

test('a database outage may follow provider acceptance and must remain uncertain', async () => {
  await assert.rejects(submitGeneration({}, async () => Response.json({ code: 'credits_unavailable', error: 'storage unavailable' }, { status: 503 })), error => error instanceof CanvasClientError && error.uncertain);
});

test('opaque timeout and proxy responses keep the submission uncertain and retain references', async () => {
  for (const status of [400,403,408,409,425,502]) {
    for (const body of ['<html>gateway response</html>','', 'null', '[]']) {
      await assert.rejects(submitGeneration({},async()=>new Response(body,{status})),error=>error instanceof CanvasClientError&&error.uncertain);
    }
  }
});
