'use client';
/* Document navigation only when crossing the isolated workspace boundary. */
/* eslint-disable @next/next/no-html-link-for-pages */

import { useEffect } from 'react';
import MemberLogin from './MemberLogin';
import ThemeSwitch from './ThemeSwitch';
import { localeOptions } from '../i18n';
import { useSiteLocale, saveLocale } from '../useSiteLocale';

const labels = {
  ko: ['광고', '이미지', '영상', '캔버스', '스튜디오', '둘러보기', 'API · MCP', '회원 창작 도구'],
  en: ['Ads', 'Image', 'Video', 'Canvas', 'Studio', 'Explore', 'API · MCP', 'Member tools'],
  zh: ['广告', '图片', '视频', '画布', '创作室', '探索', 'API · MCP', '会员工具'],
  ja: ['広告', '画像', '動画', 'キャンバス', 'スタジオ', '探索', 'API · MCP', '会員ツール'],
};
const paths = ['/#ads', '/#image', '/#video', '/#board', '/#director', '/#explore', '/#connect'];
export default function SiteHeader() {
  const locale = useSiteLocale();
  useEffect(() => { document.documentElement.lang = localeOptions.find(x => x.code === locale)?.htmlLang || locale; }, [locale]);
  return <header className="site-header unified-header launch-header">
    <a className="brand" href="/" aria-label="Bottopia"><svg width="24" height="24" viewBox="0 0 100 102" aria-hidden="true"><g transform="rotate(-9 50 50)"><path fill="currentColor" d="M12 34Q15 15 37 13L63 12Q83 11 88 31L92 55Q94 74 72 79L57 82L45 94Q39 99 36 90L34 84Q8 84 9 61Z"/><path d="M38 41v14M61 41v14" stroke="#111214" strokeWidth="11" strokeLinecap="round"/></g></svg>Bottopia</a>
    <nav className="primary-navigation" aria-label={locale === 'ko' ? '주 메뉴' : 'Main navigation'}>
      {paths.map((path, i) => <a key={path} href={path}>{labels[locale][i]}</a>)}
    </nav>
    <div className="header-actions"><a className="header-inquiry" href="/tools">{labels[locale][7]}</a>
      <a className="launch-profile" href="/profile" aria-label={{ko:'내 프로필',en:'My profile',ja:'プロフィール',zh:'我的主页'}[locale]}><svg viewBox="0 0 24 24" width="19" height="19" stroke="currentColor" strokeWidth="1.65" fill="none" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 7 0 0 1 16 0"/></svg></a><ThemeSwitch /><MemberLogin compact locale={locale} />
      <label className="locale-select"><span className="globe-icon" aria-hidden="true" /><span className="sr-only">언어 / Language</span><select value={locale} onChange={e => saveLocale(e.target.value as typeof locale)}>{localeOptions.map(x => <option key={x.code} value={x.code}>{x.label}</option>)}</select></label>
    </div>
  </header>;
}
