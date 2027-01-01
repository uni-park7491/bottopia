import { readFileSync } from 'node:fs';
import path from 'node:path';

// Serve Studio as the top-level document, independent of member-only React pages.
export const dynamic = 'force-static';
export function GET() {
  const html = readFileSync(path.join(process.cwd(), 'web-bottopia/index.generated.html'), 'utf8');
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
