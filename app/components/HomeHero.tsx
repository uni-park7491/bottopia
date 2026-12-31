'use client';
/* Workspace navigation needs a full document load for its isolation headers. */
/* eslint-disable @next/next/no-html-link-for-pages */
import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';
import type { Locale } from '../i18n';
import LocalCalculator from './LocalCalculator';

const copy = {
  ko: {
    lines: [['빈자리, 광고로','채워도 될까요?'], ['도깨비가 건넨','짚신 한 켤레'], ['우리 매장 사진이','광고가 되기까지']],
    details: ['광고비를 쓰기 전에, 몇 명이 더 와야 이익이 날지 계산해 보세요.', '“너, 내가 보이냐?”  야간요괴민원처리반 외전 〈짚신〉 1편', '같은 매장을 소개하는 15초 영상 2편을 비교해 보세요.'],
    guest: '광고 스튜디오 체험', tools: '창작실 열기', play: '재생', close: '닫기', featured: '도깨비 〈짚신〉 1편',
    prev: '이전 배너', next: '다음 배너', calc: '손익 계산', ads: '광고 제작', work: '작품 보기', people: '커뮤니티',
    shortcuts: '원하는 작업부터 시작하기', cards: ['캔버스','시나리오','목소리 · TTS','광고 스튜디오'],
  },
  en: {
    lines: [['Can ads fill','empty slots?'], ['A goblin’s gift','of straw shoes'], ['From shop photo','to a short ad']],
    details: ['See how many new customers you need to cover the cost of ads.', '“You can see me?” Watch Straw Shoes, episode 1.', 'Compare two 15-second ads for the same salon.'],
    guest: 'Try Ad Studio', tools: 'Open tools', play: 'Watch', close: 'Close', featured: 'Straw Shoes · Ep. 1',
    prev: 'Previous slide', next: 'Next slide', calc: 'Break-even', ads: 'Make an ad', work: 'Films', people: 'Community',
    shortcuts: 'Pick a starting point', cards: ['Canvas','Script','Voice · TTS','Ad Studio'],
  },
  ja: {
    lines: [['空き枠、広告で','埋まるかな？'], ['鬼からの','わらじ'], ['お店の写真が','広告になるまで']],
    details: ['何人のお客様が増えれば利益が出るか、計算してみましょう。','「俺が見えるのか？」外伝『わらじ』第1話','同じサロンの15秒の広告を2本比較してみましょう。'],
    guest: '広告制作を体験', tools: '創作ツール', play: '再生', close: '閉じる', featured: '鬼『わらじ』第1話',
    prev: '前へ', next: '次へ', calc: '損益計算', ads: '広告制作', work: '作品', people: 'コミュニティ',
    shortcuts: '作りたいものから', cards: ['キャンバス','シナリオ','音声 · TTS','広告スタジオ'],
  },
  zh: {
    lines: [['做广告能填满','空余时段吗？'], ['鬼怪送的','一双草鞋'], ['从店铺照片','到广告短片']],
    details: ['先算算需要多少位新顾客，才能收回广告成本。','“你看得见我？” 番外篇《草鞋》第1集','比较同一家美发店的两条15秒广告。'],
    guest: '体验广告工作室', tools: '创作工具', play: '播放', close: '关闭', featured: '鬼怪《草鞋》第1集',
    prev: '上一张', next: '下一张', calc: '盈亏计算', ads: '制作广告', work: '作品', people: '社区',
    shortcuts: '选择创作方式', cards: ['画布','剧本','配音 · TTS','广告工作室'],
  },
} as const;

const frames = ['/ads/look4.jpg', '/films/goblin.webp', '/ads/look7.jpg'];
const tools = [
  ['/tools?tab=canvas','/films/goblin.webp'],
  ['/tools?tab=scenes','/ads/look7.jpg'],
  ['/tools?tab=audio','/ads/look4.jpg'],
  ['/ads','/films/serum.webp'],
];

function Arrow({ up=false }: { up?: boolean }) {
  return <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path transform={up ? 'rotate(-45 12 12)' : undefined} d="M4 12h16m-7-7 7 7-7 7"/></svg>;
}

export default function HomeHero({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const [slide, setSlide] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  function play() {
    dialog.current?.showModal();
    // Keep the native controls available if the browser requires another tap.
    film.current?.play().catch(() => film.current?.focus());
  }
  return <div className="launch-home" id="top">
    <section className="launch-hero" aria-labelledby="home-hero-title" data-slide={slide}>
      <Image key={slide} src={frames[slide]} className="launch-cover" alt="" fill unoptimized preload={slide === 0}/>
      <div className="launch-width launch-stage">
        <div className="launch-copy" aria-live="polite" aria-atomic="true">
          <div className="launch-label"><i/>{slide === 1 ? 'Bottopia Originals' : slide === 2 ? 'Bottopia Ads' : 'Bottopia Local'}</div>
          <h1 id="home-hero-title">{t.lines[slide][0]}<br/>{t.lines[slide][1]}</h1>
          <p>{t.details[slide]}</p>
          <div className="launch-cta">
            {slide === 1 ? <button onClick={play}>{t.play}<Arrow/></button> : <a href="/ads">{t.guest}<Arrow/></a>}
            <a href="/tools">{t.tools}<Arrow up/></a>
          </div>
        </div>
        <div className="launch-control">
          <button className="launch-film" onClick={play} aria-haspopup="dialog">
            <span><Image src="/films/goblin.webp" width={72} height={42} alt="" unoptimized/><svg aria-hidden="true" viewBox="0 0 20 20"><path d="M6 3L17 10L6 17Z" fill="currentColor"/></svg></span>
            <b>{t.featured}<small>01:18</small></b>
          </button>
          <span className="launch-counter">0{slide+1} <span>/ 03</span></span>
          {[-1,1].map(d=><button key={d} className="launch-cycle" aria-label={d===1?t.next:t.prev} onClick={()=>setSlide(i=>(i+frames.length+d)%frames.length)}>
            <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d={d===1?'M7 5l5 5-5 5':'M13 5l-5 5 5 5'}/></svg>
          </button>)}
        </div>
      </div>
    </section>
    <div className="launch-width">
      <nav className="launch-sections">
        <a href="#calculator"><svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6" fill="none" aria-hidden="true"><path d="M2 14l7-7 4 4 9-9M5 21v-5m5 5v-9m5 9v-7m5 7V9"/></svg>{t.calc}</a>
        <a href="/ads">{t.ads}<Arrow up/></a>
        <a href="#work">{t.work}</a>
        <Link href="/community">{t.people}</Link>
      </nav>
      <div id="calculator"><LocalCalculator locale={locale}/></div>
      <section className="launch-shortcuts">
        <div><h2>{t.shortcuts}</h2><a href="/tools">{t.tools} <Arrow up/></a></div>
        <div className="launch-tiles">
          {tools.map(([url,src],i)=><a href={url} key={url}><Image unoptimized src={src} fill alt=""/><span>{t.cards[i]}<Arrow up/></span></a>)}
        </div>
      </section>
    </div>
    <dialog className="launch-player" ref={dialog} aria-label={t.featured} onClose={()=>film.current?.pause()} onClick={e=>{ if(e.target===e.currentTarget) dialog.current?.close(); }}>
      <div><strong>{t.featured}</strong><button aria-label={t.close} onClick={()=>dialog.current?.close()}>×</button></div>
      <video ref={film} aria-label={t.featured} src="/films/goblin.mp4" preload="none" playsInline controls poster="/films/goblin.webp"/>
      <a href="https://www.instagram.com/bot.topia/reel/DhhOUG5TvtF/" rel="noopener noreferrer" target="_blank">Instagram <Arrow up/></a>
    </dialog>
  </div>;
}
