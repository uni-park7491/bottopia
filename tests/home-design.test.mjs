import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');

test('the public root serves the complete Studio document without the old archive', () => {
  const handler = read('app/route.ts');
  assert.match(handler, /web-studio\/index.generated.html/);
  assert.match(handler, /text\/html/);
  assert.match(JSON.parse(read('package.json')).scripts.prebuild, /studio\/build.cjs/);
  const home=read('web-studio/local.js'), studio=read('web-studio/app.js');
  assert.match(home,/빈자리, 광고로/);
  assert.match(home,/loc-feature/);
  assert.match(home,/href="\/ads"/);
  assert.match(home,/controls playsinline preload="metadata"/);
  for(const screen of ['home','local','canvas','studio','explore','library','jobs','ads','promote','batch']) assert.ok(studio.includes("'"+screen+"'"));
  for(const path of ['/tools','/tools?tab=canvas','/tools?tab=audio','/tools?tab=scenes','/privacy','/profile']) assert.ok(studio.includes('href="'+path+'"'));
  assert.doesNotMatch(studio, /CreatorArchive|\/api\/works/);
  for(const title of ['손익 계산','매장 정보','빈자리 안내','결과 기록','지점 비교'])assert.ok(home.includes(title));
  for(const {file} of Object.values(JSON.parse(read('web-studio/media.json')))) assert.ok(readFileSync(new URL('../web-studio/'+file,import.meta.url)).length>1000);
  for(const file of ['films/goblin.webp','films/goblin.mp4','ads/look4.jpg','ads/look7.jpg']) {
    const size = readFileSync(new URL('../public/' + file, import.meta.url)).length;
    assert.ok(size > 1024 && size < (file.endsWith('.mp4') ? 20000000 : 350000));
  }
});

test('guest ad studio is static, restricts network access and keeps links local', () => {
  const config = read('next.config.ts');
  assert.match(config, /source: '\/ads', destination: '\/ads\/index.html'/);
  const html = read('public/ads/index.html');
  assert.match(html, /base href="\/ads\/"/);
  assert.match(html, /connect-src 'none'/);
  assert.match(html, /form-action 'none'/);
  for (const [,file] of html.matchAll(/<script defer src="([^"]+)"/g)) {
    assert.doesNotMatch(read('public/ads/'+file), /\b(fetch|sendBeacon|XMLHttpRequest|WebSocket)\s*\(/);
  }
  assert.match(read('public/ads/studio.js'), /게재되지 않습니다/);
  assert.match(read('app/tools/page.tsx'), /if \(!user\) redirect/);
});

test('studio has responsive controls, real editing modules and gesture handling', () => {
  const css=read('web-studio/local.css');
  assert.match(css,/@media/);
  assert.match(css,/prefers-reduced-motion/);
  assert.match(read('web-studio/graph.js'), /contextmenu/);
  const builder=read('web-studio/build.cjs');
  for(const moduleName of ['graph','intent','batch','agent','studio14','local','handoff','adfilm14']) assert.ok(builder.includes(moduleName));
  const catalog=JSON.parse(read('web-studio/models.json'));
  assert.ok(catalog.some(x=>x.kind==='image') && catalog.some(x=>x.kind==='video'));
  assert.equal(new Set(catalog.map(x=>x.id)).size,catalog.length);
});

test('canvas includes exact built-in asset URLs alongside local uploads', () => {
  const graph = read('web-studio/graph.js');
  const app = read('web-studio/app.js');
  assert.match(graph, /Object.hasOwn\(raw, a.id\) && a.src === raw\[a.id\]/);
  assert.match(graph, /library.has\('27'\)/);
  assert.match(app, /src:raw\[id\]/);
  assert.ok(JSON.parse(read('web-studio/media.json'))['27']);
});

test('ad handoff accepts only exact catalog assets and produces portable data URLs', async () => {
  const {runInNewContext}=await import('node:vm');
  const src=read('web-studio/direct.js');
  const actions=[];
  const raw={city:'/boto/city-a1.mp4',image:'/boto/photo-a2.webp'};
  const parse=runInNewContext(src.slice(src.indexOf('const dxImg='),src.indexOf('const dxData='))+
    src.slice(src.indexOf('async function dxCatalogData('),src.indexOf('async function dxExample('))+';dxCatalogData',{
    raw,
    async fetch(url,options){
      actions.push(url);
      assert.equal(options.mode,'same-origin');
      assert.equal(options.redirect,'error');
      return {ok:true,blob:async()=>new Blob(['example'],{type:url===raw.city?'video/mp4':'image/webp'})};
    },
    dxData:async file=>'data:'+file.type+';base64,'+Buffer.from(await file.arrayBuffer()).toString('base64')
  });
  assert.match(await parse(raw.city),/^data:video\/mp4;base64,/);
  assert.match(await parse(raw.image),/^data:image\/webp;base64,/);
  await assert.rejects(parse('/boto/not-in-catalog.webp'));
  await assert.rejects(parse('https://example.org/test.mp4'));
  assert.deepEqual(actions,[raw.city,raw.image]);
});
