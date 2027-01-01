'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useSiteLocale } from '../useSiteLocale';

const text = {
  ko: { menu:'모바일 메뉴', names:['둘러보기','도구','캔버스','광고','내 프로필'], offline:'인터넷 연결이 끊겼습니다. 업로드와 저장은 연결 후 다시 시도하세요.' },
  en: { menu:'Mobile navigation', names:['Explore','Tools','Canvas','Ads','Profile'], offline:'You are offline. Reconnect before uploading or saving.' },
  zh: { menu:'移动导航', names:['探索','工具','画布','广告','我的'], offline:'网络已断开。重新连接后再上传或保存。' },
  ja: { menu:'モバイルメニュー', names:['探索','ツール','キャンバス','広告','プロフィール'], offline:'オフラインです。接続後にアップロードや保存を再試行してください。' },
};
const paths = ['/#explore', '/tools', '/#board', '/#ads', '/profile'];
const icons = [<><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></>,<><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/></>,<><rect x="3" y="4" width="7" height="6" rx="1.5"/><rect x="14" y="14" width="7" height="6" rx="1.5"/><path d="M10 7h4a3 3 0 0 1 3 3v4"/></>,<><path d="M4 9h4l12-5v15L8 15H4zM8 9v6m-3 0 2 5h3l-2-5"/></>,<><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></>];

export default function MobileApp() {
  const pathname = usePathname();
  const locale = useSiteLocale();
  const t = text[locale];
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

    <nav className="mobile-app-nav" aria-label={t.menu}>
      {paths.map((path, index) => {
        const active = path === '/#explore' ? pathname.startsWith('/works/') : pathname === path || pathname.startsWith(path+'/');
        const NavLink = path === '/profile' && !pathname.startsWith('/tools') ? Link : 'a';
        return <NavLink key={path} href={path} aria-current={active ? 'page' : undefined}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{icons[index]}</svg><span>{t.names[index]}</span></NavLink>;
      })}
    </nav>
  </>;
}
