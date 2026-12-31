'use client';
/* Document navigation only when crossing the isolated workspace boundary. */
/* eslint-disable @next/next/no-html-link-for-pages */

import { useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import MemberLogin from './MemberLogin';
import ThemeSwitch from './ThemeSwitch';
import { localeOptions } from '../i18n';
import { useSiteLocale, saveLocale } from '../useSiteLocale';

const labels = {
  ko: ['탐색', '창작 도구', '크리에이터', '커뮤니티', '자료', '재미', '소개', '작품 올리기'],
  en: ['Explore', 'Tools', 'Creators', 'Community', 'Resources', 'Fun', 'About', 'Upload work'],
  zh: ['探索', '创作工具', '创作者', '社区', '资料', '趣味', '关于', '上传作品'],
  ja: ['探索', '創作ツール', 'クリエイター', 'コミュニティ', '資料', '楽しみ', '紹介', '作品を投稿'],
};
const paths = ['/', '/tools', '/creators', '/community', '/resources', '/fun', '/about'];
export default function SiteHeader() {
  const pathname = usePathname();
  const home = pathname === '/';
  const WorkspaceLink = pathname.startsWith('/tools') ? 'a' : Link;
  const locale = useSiteLocale();
  useEffect(() => { document.documentElement.lang = localeOptions.find(x => x.code === locale)?.htmlLang || locale; }, [locale]);
  return <header className={home ? 'site-header unified-header launch-header' : 'site-header unified-header'}>
    <WorkspaceLink className="brand" href="/" aria-label="BOTTOPIA"> {home ? <><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fillRule="evenodd" transform="rotate(-10 12 12)" d="M3 4Q6 1 12 1Q20 1 22 8T20 18Q18 20 11 20L7 23Q5 24 5 19Q1 18 1 12T3 4M7 9v3a1.55 1.55 0 0 0 3.1 0V9A1.55 1.55 0 0 0 7 9M13 9v3a1.55 1.55 0 0 0 3.1 0V9A1.55 1.55 0 0 0 13 9"/></svg>Bottopia</> : <><Image src="/bottopia-mascot.webp" alt="" width={40} height={40} />BOTTOPIA</>}</WorkspaceLink>
    <nav className="primary-navigation" aria-label={locale === 'ko' ? '주 메뉴' : 'Main navigation'}>
       {home && <a href="/ads">{{ko:'광고 스튜디오',en:'Ad Studio',ja:'広告スタジオ',zh:'广告工作室'}[locale]}</a>}
      {paths.map((path, i) => { const NavLink = path === '/tools' ? 'a' : WorkspaceLink; if (home && i === 0) return null; return <NavLink key={path} href={path} aria-current={(path === '/' ? pathname === '/' || pathname.startsWith('/works/') : pathname === path || pathname.startsWith(path + '/')) ? 'page' : undefined}>{labels[locale][i]}</NavLink>; })}
    </nav>
    <div className="header-actions"><WorkspaceLink className="header-inquiry" href="/studio">{labels[locale][7]}</WorkspaceLink> {home && <WorkspaceLink className="launch-profile" href="/profile" aria-label={{ko:'내 프로필',en:'My profile',ja:'プロフィール',zh:'我的主页'}[locale]}><svg viewBox="0 0 24 24" width="19" height="19" stroke="currentColor" strokeWidth="1.65" fill="none" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 7 0 0 1 16 0"/></svg></WorkspaceLink>}<ThemeSwitch /><MemberLogin compact locale={locale} />
      <label className="locale-select"><span className="globe-icon" aria-hidden="true" /><span className="sr-only">언어 / Language</span><select value={locale} onChange={e => saveLocale(e.target.value as typeof locale)}>{localeOptions.map(x => <option key={x.code} value={x.code}>{x.label}</option>)}</select></label>
    </div>
  </header>;
}
