import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/', name: 'Bottopia Studio', short_name: 'BOTTOPIA',
    description: '이미지·영상 창작실, 노드 캔버스, 매장 광고 스튜디오.',
    lang: 'ko', start_url: '/', scope: '/', display: 'standalone',
    background_color: '#111318', theme_color: '#111318',
    icons: [
      { src: '/app-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/app-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/app-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: '창작실', url: '/#home' },
      { name: '창작 도구', url: '/tools' },
      { name: '광고 스튜디오', url: '/ads' },
    ],
  };
}
