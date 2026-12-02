const IMAGE_LIMIT = 10 * 1024 * 1024;
const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

export function droppedImageUrl(data: Pick<DataTransfer, 'getData'>): string | null {
  const value = (data.getData('text/uri-list') || data.getData('text/plain')).split(/\r?\n/).find(line => line.trim() && !line.startsWith('#'))?.trim();
  if (!value) return null;
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

// Fetch in the browser with CORS; never proxy arbitrary image addresses through the server.
export async function downloadDroppedImage(url: string, fetcher: typeof fetch = fetch): Promise<File> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetcher(url, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer', signal: controller.signal });
    const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase() ?? '';
    if (!response.ok || !IMAGE_TYPES.has(type) || Number(response.headers.get('content-length')) > IMAGE_LIMIT || !response.body) throw new Error();
    const reader = response.body.getReader(), chunks: BlobPart[] = [];
    let bytes = 0;
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > IMAGE_LIMIT) { await reader.cancel(); throw new Error(); }
      chunks.push(chunk.value);
    }
    if (!bytes) throw new Error();
    const extension = type === 'image/jpeg' ? 'jpg' : type.split('/')[1];
    return new File(chunks, `image-${crypto.randomUUID().slice(0, 8)}.${extension}`, { type });
  } catch {
    throw new Error('이 이미지는 직접 가져올 수 없습니다. JPG·PNG·WebP 파일로 저장한 뒤 놓아주세요.');
  } finally { clearTimeout(timer); }
}
