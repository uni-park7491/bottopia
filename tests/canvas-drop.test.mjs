import test from 'node:test';
import assert from 'node:assert/strict';
import { droppedImageUrl, downloadDroppedImage } from '../app/tools/canvas/canvas-drop.ts';

test('image address drops accept web URLs and ignore executable or credential URLs', () => {
  const data = value => ({ getData: type => type === 'text/uri-list' ? value : '' });
  assert.equal(droppedImageUrl(data('# comment\r\nhttps://images.example/test.png')), 'https://images.example/test.png');
  for (const value of ['javascript:alert(1)', 'file:///private/image.png', 'data:image/png;base64,abc', 'https://user:pass@example.com/a.png']) assert.equal(droppedImageUrl(data(value)), null);
});

test('web image import omits credentials and retains image bytes as a file', async () => {
  let options;
  const file = await downloadDroppedImage('https://images.example/test.png', async (_, init) => {
    options = init;
    return new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/png' } });
  });
  assert.equal(options.credentials, 'omit');
  assert.equal(options.mode, 'cors');
  assert.equal(options.referrerPolicy, 'no-referrer');
  assert.equal(file.type, 'image/png');
  assert.deepEqual([...new Uint8Array(await file.arrayBuffer())], [1, 2, 3]);
});

test('blocked, non-image and oversized web drops fail without a server proxy', async () => {
  const denied = [
    async () => { throw new TypeError('CORS'); },
    async () => new Response('<html>private</html>', { headers: { 'content-type': 'text/html' } }),
    async () => new Response('x', { headers: { 'content-type': 'image/png', 'content-length': String(10 * 1024 * 1024 + 1) } }),
    async () => new Response(new Uint8Array(10 * 1024 * 1024 + 1), { headers: { 'content-type': 'image/png' } }),
  ];
  for (const fetcher of denied) await assert.rejects(downloadDroppedImage('https://images.example/test.png', fetcher), /파일로 저장/);
});
