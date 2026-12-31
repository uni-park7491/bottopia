import type { Metadata, Viewport } from 'next';
import './globals.css';
import './refinement.css';
import './site-theme.css';
import './brand-theme.css';
import './home-design.css';
import './mobile-app.css';
import MobileApp from './components/MobileApp';
import SiteHeader from './components/SiteHeader';
import Link from 'next/link';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Bottopia Studio | 광고 스튜디오와 AI 창작 도구',
  description: '매장 광고의 손익을 계산하고 광고 제작과 성과 비교를 체험하세요. 봇토피아 창작 도구에서 이미지와 영상을 만들고 크리에이터들의 작품도 만나보세요.',
  icons: { icon: '/favicon.svg', apple: '/apple-touch-icon.png' },
  appleWebApp: { capable:true, title:'BOTTOPIA', statusBarStyle:'default' },
  openGraph: {
    title: 'Bottopia Studio | 광고 스튜디오와 AI 창작 도구',
    description: '광고 스튜디오를 로그인 없이 체험하고, AI 창작 도구와 봇토피아 오리지널 작품을 만나보세요.',
    type: 'website',
    images: [{ url: '/films/goblin.webp', width: 1280, height: 720, alt: '봇토피아 오리지널 · 도깨비 〈짚신〉' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Bottopia Studio | 광고 스튜디오와 AI 창작 도구',
    description: '광고 스튜디오를 로그인 없이 체험하고, AI 창작 도구와 봇토피아 오리지널 작품을 만나보세요.',
    images: ['/films/goblin.webp'],
  },
};

export const viewport: Viewport = {
  width:'device-width', initialScale:1, viewportFit:'cover',
  themeColor: [{ media:'(prefers-color-scheme: light)', color:'#f7f8fa' }, { media:'(prefers-color-scheme: dark)', color:'#111318' }],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: `(()=>{let t;try{t=localStorage.getItem('bottopia-theme')}catch{}document.documentElement.dataset.theme=t==='light'||t==='dark'?t:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'})()` }} /></head>
      <body><SiteHeader /><MobileApp />{children}<div className="site-legal-footer" style={{ padding: '24px', textAlign: 'center', fontSize: '14px', lineHeight: 1.8 }}><Link href="/privacy">개인정보처리방침 · Privacy Policy</Link></div></body>
    </html>
  );
}
