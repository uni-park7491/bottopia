'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useSiteLocale } from '../useSiteLocale';

const text = {
  ko: { menu:'모바일 메뉴', names:['탐색','창작 도구','올리기','커뮤니티','내 프로필'], offline:'인터넷 연결이 끊겼습니다. 업로드와 저장은 연결 후 다시 시도하세요.' },
  en: { menu:'Mobile navigation', names:['Explore','Tools','Upload','Community','Profile'], offline:'You are offline. Reconnect before uploading or saving.' },
  zh: { menu:'移动导航', names:['探索','工具','上传','社区','我的'], offline:'网络已断开。重新连接后再上传或保存。' },
  ja: { menu:'モバイルメニュー', names:['探索','ツール','投稿','コミュニティ','プロフィール'], offline:'オフラインです。接続後にアップロードや保存を再試行してください。' },
};
const paths = ['/', '/tools', '/studio', '/community', '/profile'];
const icons = [<><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></>,<><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/></>,<><path d="M12 5v14M5 12h14"/></>,<><path d="M21 11a8 8 0 0 1-8 8H5l-3 3V11a9 9 0 0 1 19 0Z"/></>,<><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></>];

export default function MobileApp() {
  const pathname = usePathname();
  const locale = useSiteLocale();
  const t = text[locale];
  const ExtraLink = pathname.startsWith('/tools') ? 'a' : Link;
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const updateNetwork = () => setOffline(!navigator.onLine);
    updateNetwork();
    window.addEventListener('online', updateNetwork);
    window.addEventListener('offline', updateNetwork);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope:'/', updateViaCache:'none' }).catch(() => {
        // Navigation and network notices also work without offline caching.
      });
    }
    return () => {
      window.removeEventListener('online', updateNetwork);
      window.removeEventListener('offline', updateNetwork);
    };
  }, []);

  return <>
    {offline && <p className="app-network-notice" role="status">{t.offline}</p>}
    <div className="mobile-extra-links">
      <ExtraLink href="/resources" aria-current={pathname.startsWith('/resources') ? 'page' : undefined}>{({ko:'자료',en:'Resources',zh:'资料',ja:'資料'})[locale]}</ExtraLink>
      <ExtraLink href="/fun" aria-current={pathname.startsWith('/fun') ? 'page' : undefined}>{({ko:'재미',en:'Fun',zh:'趣味',ja:'楽しみ'})[locale]}</ExtraLink>
      <ExtraLink href="/creators">{({ko:'크리에이터',en:'Creators',zh:'创作者',ja:'クリエイター'})[locale]}</ExtraLink>
      <ExtraLink href="/about">{({ko:'소개',en:'About',zh:'关于',ja:'紹介'})[locale]}</ExtraLink>
    </div>
    <nav className="mobile-app-nav" aria-label={t.menu}>
      {paths.map((path, index) => {
        const active = path === '/' ? pathname === '/' || pathname.startsWith('/works/') : pathname === path || pathname.startsWith(path+'/');
        const NavLink = path === '/tools' || pathname.startsWith('/tools') ? 'a' : Link;
        return <NavLink key={path} href={path} aria-current={active ? 'page' : undefined}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{icons[index]}</svg><span>{t.names[index]}</span></NavLink>;
      })}
    </nav>
  </>;
}
