import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');

test('public entry points coexist with the creator archive and isolated tools', () => {
  const hero = read('app/components/HomeHero.tsx');
  assert.match(hero, /빈자리, 광고로/);
  for (const target of ['#work', '/tools', '/community','/ads','#calculator']) assert.ok(hero.includes('href="' + target + '"'));
  assert.match(hero, /<a href="\/tools"/);
  assert.match(hero, /<LocalCalculator locale=/);
  assert.match(hero, /<video[^>]+preload="none"[^>]+playsInline controls/);
  assert.doesNotMatch(hero, /autoPlay/);
  for (const file of ['films/goblin.webp','films/goblin.mp4','ads/look4.jpg','ads/look7.jpg','films/serum.webp']) {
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

test('home responds to compact screens and reduced motion', () => {
  const css = read('app/home-design.css');
  for (const check of ['max-width:760px','max-width:380px','prefers-reduced-motion:reduce','repeat(2,1fr)']) assert.ok(css.includes(check));
});
