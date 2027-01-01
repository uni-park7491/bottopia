import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');

test('the public root serves the complete Studio document without the old archive', () => {
  const handler = read('app/route.ts');
  assert.match(handler, /web-bottopia\/index.generated.html/);
  assert.match(handler, /text\/html/);
  assert.match(JSON.parse(read('package.json')).scripts.prebuild, /web-bottopia\/build.cjs/);
  const home=read('web-bottopia/showcase.js'), studio=read('web-bottopia/app.js');
  assert.match(home,/이미지와 영상 창작부터 광고 제작과 집행 준비까지/);
  assert.match(home,/playsinline preload="metadata"/);
  assert.doesNotMatch(home,/빈자리, 광고로|가게 광고 6종|쿠폰 등록/);
  for(const screen of ['image','video','ads','board','director','anime','explore','connect','request','credits']) assert.ok(studio.includes("'"+screen+"'"),screen);
  assert.doesNotMatch(studio, /CreatorArchive|\/api\/works|\/api\/v1\/board/);
  const member = read('web-bottopia/member.js');
  for(const path of ['/tools?tab=canvas','/privacy','/profile','/api/credits','/admin/credits']) assert.ok(member.includes(path),path);
  assert.match(member,/wallet.userId!==member.id/);
  assert.match(read('web-bottopia/cloud.js'),/expectedRevision/);
  assert.match(read('web-bottopia/media-api.js'),/entry\?\.canGenerate===true/);
  assert.match(read('web-bottopia/board.js'),/contextmenu/);
  assert.match(read('web-bottopia/showcase.css'),/prefers-reduced-motion/);
  for(const file of ['goblin.webp','goblin.mp4','cityStill.jpg','city.mp4','teaser.mp4','meal.jpg']) {
    assert.ok(readFileSync(new URL('../web-bottopia/'+file,import.meta.url)).length > 1024);
  }
  for(const file of ['films/goblin.webp','films/goblin.mp4','ads/look4.jpg','ads/look7.jpg']) {
    const size = readFileSync(new URL('../public/' + file, import.meta.url)).length;
    assert.ok(size > 1024 && size < (file.endsWith('.mp4') ? 20000000 : 350000));
  }
});

test('guest ad studio is static, restricts network access and keeps links local', () => {
  const config = read('next.config.ts');
  assert.match(config, /source: '\/ads', destination: '\/#ads'/);
  const ads = read('web-bottopia/ads.js');
  assert.doesNotMatch(ads, /(sendBeacon|XMLHttpRequest|WebSocket)\s*\(|\/api\/campaign/);
  assert.match(ads, /sessionStorage/);
  assert.match(read('web-bottopia/account.js'), /\/api\/inquiries/);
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
