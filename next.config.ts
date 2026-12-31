import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  turbopack: { root: process.cwd() },
  allowedDevOrigins: ['127.0.0.1'],
  // Retire the former portfolio indexes. Existing work permalinks and member data stay intact.
  async redirects() {
    return [
      { source: '/:index(original|creators|community)', destination: '/#explore', permanent: false },
      { source: '/:index(about|ecosystem|resources|fun)', destination: '/#home', permanent: false },
      { source: '/canvas', destination: '/#canvas', permanent: false },
      { source: '/create', destination: '/#home', permanent: false },
    ];
  },
  async rewrites() {
    // The guest studio is a standalone client-only document outside the authenticated workspace.
    return { beforeFiles: [{ source: '/ads', destination: '/ads/index.html' }], afterFiles: [], fallback: [] };
  },
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'" },
    ] }, { source:'/sw.js', headers:[
      { key:'Cache-Control', value:'no-cache, no-store, must-revalidate' },
      { key:'Content-Type', value:'application/javascript; charset=utf-8' },
      { key:'Service-Worker-Allowed', value:'/' },
    ] }, ...[
      { source: '/tools/:path*' },
      // Dedicated workers need the same embedder policy as their document.
      { source: '/vendor/:path*' },
      { source: '/_next/static/:path*' },
    ].map(rule => ({ ...rule, headers: [
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
      { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' },
    ] }))];
  },
};

export default nextConfig;
