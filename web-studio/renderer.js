/* Local, silent canvas renderer. The caller owns input URLs and returned Blobs. */
(() => {
  'use strict';

  const ratios = { '9:16': [9, 16], '4:5': [4, 5], '1:1': [1, 1], '16:9': [16, 9], '4:3': [4, 3], '3:4': [3, 4], '21:9': [21, 9] };
  const sans = '"Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", Arial, sans-serif';
  const serif = 'Georgia, "AppleMyungjo", "Noto Serif KR", ' + sans;
  const aborted = () => new DOMException('Rendering cancelled', 'AbortError');

  function clamp(value, min, max, fallback = min) {
    if (value == null || value === '' || !Number.isFinite(Number(value))) return fallback;
    return Math.max(min, Math.min(max, Number(value)));
  }

  // Per-channel curves keep the colour grade consistent on browsers without canvas filters.
  function grade(look) {
    const curves = {
      film: [[0.97, 12], [0.95, 9], [0.87, 19]],
      warm: [[1.05, 5], [1.01, 1], [0.90, 0]],
      cool: [[0.91, 0], [1.01, 1], [1.05, 5]]
    };
    if (look !== 'mono' && !Object.hasOwn(curves, look)) return null;
    const tables = curves[look]?.map(([scale, offset]) =>
      Uint8ClampedArray.from({ length: 256 }, (_, v) => v * scale + offset));
    return (ctx, w, h) => {
      const pixels = ctx.getImageData(0, 0, w, h);
      const data = pixels.data;
      if (tables) {
        const [red, green, blue] = tables;
        for (let i = 0; i < data.length; i += 4) {
          data[i] = red[data[i]];
          data[i + 1] = green[data[i + 1]];
          data[i + 2] = blue[data[i + 2]];
        }
      } else {
        for (let i = 0; i < data.length; i += 4) {
          const y = (54 * data[i] + 183 * data[i + 1] + 19 * data[i + 2]) >> 8;
          data[i] = data[i + 1] = data[i + 2] = y;
        }
      }
      ctx.putImageData(pixels, 0, 0);
    };
  }

  function setup(canvas, opts, edge) {
    const [x, y] = ratios[opts.ratio] || ratios['9:16'];
    canvas.width = edge * x / Math.min(x, y);
    canvas.height = edge * y / Math.min(x, y);
    const correct = grade(opts.look);
    const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: !!correct });
    ctx.imageSmoothingQuality = 'high';
    return {
      canvas, ctx, edge, width: canvas.width, height: canvas.height,
      video: opts.type === 'video', motion: Boolean(opts.motion ?? (opts.mode === 'video')),
      camera: ['still', 'pan', 'pull'].includes(opts.camera) ? opts.camera : 'push',
      correct, zoom: clamp(opts.zoom, 1, 2),
      focusX: clamp(opts.focusX, 0, 100, 50) / 100, focusY: clamp(opts.focusY, 0, 100, 50) / 100,
      seconds: Math.min(60, Math.max(1, Number(opts.duration) || 5)),
      title: String(opts.title || '').trim(), brand: String(opts.brand || '').trim(),
      style: opts.style, src: opts.src
    };
  }

  // Keep the same line breaks at preview, image and video resolutions.
  function wrap(ctx, text, limit, balance = false) {
    const lines = [];
    for (const para of text.split(/\r?\n/)) {
      const first = lines.length;
      let line = '';
      for (const word of para.trim().split(/\s+/)) {
        const joined = line ? line + ' ' + word : word;
        if (ctx.measureText(joined).width <= limit) {
          line = joined;
          continue;
        }
        if (line) lines.push(line);
        line = '';
        // Unspaced Hangul and long Latin words may exceed a full row.
        for (const char of word) {
          if (line && ctx.measureText(line + char).width > limit) {
            lines.push(line);
            line = '';
          }
          line += char;
        }
      }
      lines.push(line);
      // Move words back from long rows so the last line is not a lone word.
      // Never cross a line break explicitly entered by the user.
      if (balance) {
        const width = s => ctx.measureText(s).width;
        for (let i = lines.length - 1; i > first; i--) {
          const words = lines[i - 1].split(' ');
          while (words.length > 1) {
            const last = words.pop() + ' ' + lines[i];
            const prev = words.join(' ');
            const oldGap = width(lines[i - 1]) - width(lines[i]);
            if (width(last) > limit || Math.abs(width(prev) - width(last)) >= oldGap) break;
            lines[i - 1] = prev;
            lines[i] = last;
          }
        }
      }
    }
    return lines;
  }

  function typography({ edge, title, brand, style, width, height }) {
    if (!title && !brand) return null;
    const overlay = document.createElement('canvas');
    overlay.width = width;
    overlay.height = height;
    const c = overlay.getContext('2d');
    c.scale(edge / 1000, edge / 1000);
    const w = width * 1000 / edge, h = height * 1000 / edge;
    const bold = style === 'bold', editorial = style === 'editorial';
    const margin = bold ? 60 : 73;
    const maxWidth = w - 2 * margin;
    const x = bold ? w / 2 : margin;
    const titleFont = size => editorial ? '500 ' + size + 'px ' + serif
      : (bold ? '900 ' : '700 ') + size + 'px ' + sans;
    let size = bold ? 136 : editorial ? 109 : 94;
    const leading = bold ? 1.08 : 1.17;
    let lines = [];
    if (title) {
      for (; size >= 42; size -= 2) {
        c.font = titleFont(size);
        lines = wrap(c, title, maxWidth);
        if (lines.length * size * leading <= h * 0.42 || size <= 43) break;
      }
      lines = wrap(c, title, maxWidth, true);
      const maxLines = Math.floor(h * 0.42 / (size * leading));
      if (lines.length > maxLines) {
        lines.length = maxLines;
        lines[maxLines - 1] += '…';
      }
    }
    const lineHeight = size * leading;
    const kicker = brand ? (title ? 64 : 36) : 0;
    const blockHeight = kicker + lines.length * lineHeight;
    let y = bold ? (h - blockHeight) / 2 : h - Math.max(82, h * 0.09) - blockHeight;
    const shade = c.createLinearGradient(0, bold ? 0 : Math.max(0, y - 315), 0, h);
    if (bold) {
      shade.addColorStop(0, 'rgba(6,7,10,.06)');
      shade.addColorStop(0.5, 'rgba(6,7,10,.49)');
      shade.addColorStop(1, 'rgba(6,7,10,.06)');
    } else {
      shade.addColorStop(0, 'rgba(6,7,10,0)');
      shade.addColorStop(0.65, 'rgba(6,7,10,.49)');
      shade.addColorStop(1, 'rgba(6,7,10,.74)');
    }
    c.fillStyle = shade;
    c.fillRect(0, 0, w, h);
    c.fillStyle = editorial ? '#fffcf3' : '#fff';
    c.textBaseline = 'middle';
    c.textAlign = bold ? 'center' : 'left';
    if (editorial) c.fillRect(x, y - 28, maxWidth, 1.5);
    c.shadowColor = 'rgba(0,0,0,.3)';
    c.shadowBlur = edge * 0.013;
    c.shadowOffsetY = edge * 0.002;
    if (brand) {
      c.font = '600 30px ' + sans;
      c.letterSpacing = '3px';
      c.fillText(brand, x, y + 18, maxWidth);
      c.letterSpacing = '0px';
      y += kicker;
    }
    c.font = titleFont(size);
    for (const line of lines) {
      c.fillText(line, x, y + lineHeight / 2, maxWidth);
      y += lineHeight;
    }
    return overlay;
  }

  function release(media) {
    if (!media) return;
    media.pause?.();
    media.removeAttribute('src');
    media.load?.();
  }

  async function load(scene, signal) {
    if (signal?.aborted) throw aborted();
    const media = scene.video ? document.createElement('video') : new Image();
    if (scene.video) {
      media.muted = true;
      media.playsInline = true;
      media.loop = true;
      media.preload = 'auto';
    }
    const ready = new Promise((resolve, reject) => {
      const event = scene.video ? 'loadeddata' : 'load';
      const complete = error => {
        clearTimeout(timer);
        media.removeEventListener(event, success);
        media.removeEventListener('error', failure);
        signal?.removeEventListener('abort', cancel);
        if (error) reject(error);
        else resolve();
      };
      const success = () => complete();
      const failure = () => complete(new DOMException('Cannot decode the selected media', 'EncodingError'));
      const cancel = () => complete(aborted());
      const timer = setTimeout(failure, 20000);
      signal?.addEventListener('abort', cancel, { once: true });
      media.addEventListener(event, success);
      media.addEventListener('error', failure);
      media.src = scene.src;
    });
    try {
      const label = scene.brand + scene.title;
      const fonts = label && document.fonts
        ? Promise.all([500, 600, 700, 900].map(weight =>
          document.fonts.load(weight + ' 40px "Pretendard"', label).catch(() => [])))
        : null;
      await Promise.all([ready, fonts]);
      if (signal?.aborted) throw aborted();
      const sw = media.videoWidth || media.naturalWidth;
      const sh = media.videoHeight || media.naturalHeight;
      if (!sw || !sh) throw new Error('Empty media frame');
      const { ctx, width, height, motion, camera, seconds, focusX, focusY } = scene;
      const scale = Math.max(width / sw, height / sh) * scene.zoom;
      const overlay = typography(scene);
      const paint = (elapsed = 0) => {
        const phase = (1 - Math.cos(Math.PI * clamp(elapsed / seconds, 0, 1))) / 2;
        const move = !motion || camera === 'still' ? 0 :
          camera === 'pan' ? 1 : camera === 'pull' ? 1 - phase : phase;
        const zoom = scale * (1 + 0.10 * move);
        const cw = width / zoom, ch = height / zoom;
        const margin = Math.max(0, sw - cw);
        let left = margin * focusX;
        if (motion && camera === 'pan') {
          const travel = Math.min(margin * 0.8, cw * 0.14);
          left = clamp(left - travel / 2, 0, margin - travel) + travel * phase;
        }
        ctx.fillStyle = '#141416';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(media, left, Math.max(0, sh - ch) * focusY, cw, ch, 0, 0, width, height);
        scene.correct?.(ctx, width, height);
        if (overlay) ctx.drawImage(overlay, 0, 0);
      };
      return { media, paint };
    } catch (error) {
      release(media);
      throw error;
    }
  }

  function preview(canvas, opts) {
    const scene = setup(canvas, opts, 540);
    const controller = new AbortController();
    let source, paint, frame, anchor = null, at = 0, last = -Infinity;
    let running = scene.motion;
    // A seek, font load or source change can leave a cleared canvas in the DOM.
    // Wait for the actual paint when extracting a still from a paused preview.
    let painted = false;
    const awaitingPaint = new Set();
    const notify = ready => {
      for (const done of awaitingPaint) done(ready);
      awaitingPaint.clear();
    };
    const time = () => anchor === null ? at : (at + (performance.now() - anchor) / 1000) % scene.seconds;
    const redraw = () => {
      if (!source || source.seeking || (scene.video && source.readyState < 2)) return;
      paint(time());
      painted = true;
      if (awaitingPaint.size) notify(true);
    };
    const cleanup = () => {
      at = time();
      anchor = null;
      running = false;
      controller.abort();
      notify(false);
      cancelAnimationFrame(frame);
      source?.removeEventListener('seeked', redraw);
      release(source);
      source = null;
      paint = null;
    };
    const fail = error => {
      if (controller.signal.aborted) return;
      cleanup();
      canvas.dispatchEvent(new ErrorEvent('error', { error, message: error.message }));
    };
    const align = () => {
      if (!source || !scene.video || !Number.isFinite(source.duration) || !source.duration) return;
      const position = Math.min(at, scene.seconds - 0.001) % source.duration;
      if (Math.abs(source.currentTime - position) > 0.0001) {
        painted = false;
        source.currentTime = position;
      }
    };
    const draw = now => {
      if (!running || !source) return;
      if (at + (now - anchor) / 1000 >= scene.seconds) {
        at = time();
        anchor = performance.now();
        align();
      }
      if (now - last >= 1000 / 30 - 1) {
        redraw();
        last = now;
      }
      frame = requestAnimationFrame(draw);
    };
    const start = () => {
      if (!source || !running || anchor !== null) return;
      if (at >= scene.seconds) { at = 0; align(); }
      anchor = performance.now();
      if (scene.video) source.play().catch(error => {
        if (running && error.name !== 'AbortError') fail(error);
      });
      frame = requestAnimationFrame(draw);
    };
    cleanup.time = time;
    cleanup.whenPainted = () => {
      if (controller.signal.aborted) return Promise.resolve(false);
      if (painted && !source.seeking) return Promise.resolve(true);
      return new Promise(resolve => {
        const done = ok => {
          clearTimeout(timer);
          awaitingPaint.delete(done);
          resolve(ok);
        };
        const timer = setTimeout(() => done(false), 20000);
        awaitingPaint.add(done);
      });
    };
    cleanup.pause = () => {
      if (!running) return;
      at = time();
      anchor = null;
      running = false;
      cancelAnimationFrame(frame);
      source?.pause?.();
      align();
      redraw();
    };
    cleanup.play = () => {
      if (controller.signal.aborted || !scene.motion) return;
      running = true;
      start();
    };
    cleanup.seek = seconds => {
      if (controller.signal.aborted) return;
      at = clamp(seconds, 0, scene.seconds);
      if (anchor !== null) anchor = performance.now();
      align();
      redraw();
    };
    load(scene, controller.signal).then(result => {
      if (controller.signal.aborted) return release(result.media);
      source = result.media;
      paint = result.paint;
      if (scene.video) source.addEventListener('seeked', redraw);
      align();
      redraw();
      start();
    }).catch(fail);
    return cleanup;
  }

  async function exportImage(opts) {
    const scene = setup(document.createElement('canvas'), opts, 1080);
    const { media, paint } = await load(scene);
    try {
      paint();
      return await new Promise((resolve, reject) => scene.canvas.toBlob(blob =>
        blob ? resolve(blob) : reject(new Error('PNG export failed')), 'image/png'));
    } finally {
      release(media);
    }
  }

  function recorderFor(stream) {
    for (const mimeType of ['video/mp4;codecs=avc1.42001f', 'video/mp4',
      'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']) {
      if (!MediaRecorder.isTypeSupported(mimeType)) continue;
      try {
        return new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6000000 });
      } catch { /* A browser can advertise a codec unavailable on this device. */ }
    }
    throw new DOMException('No video encoder available', 'NotSupportedError');
  }

  async function exportVideo(opts, onProgress, signal) {
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) {
      throw new DOMException('Video recording is unavailable', 'NotSupportedError');
    }
    onProgress?.(0);
    const scene = setup(document.createElement('canvas'), { motion: true, ...opts }, 720);
    const { media, paint } = await load(scene, signal);
    let stream, recorder, timer, cancel;
    try {
      if (signal?.aborted) throw aborted();
      paint();
      stream = scene.canvas.captureStream(30);
      recorder = recorderFor(stream);
      if (scene.video && scene.motion) await media.play();
      if (signal?.aborted) throw aborted();
      const chunks = [];
      const result = await new Promise((resolve, reject) => {
        cancel = () => reject(aborted());
        signal?.addEventListener('abort', cancel, { once: true });
        recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
        recorder.onerror = e => reject(e.error || new Error('Video encoding failed'));
        recorder.onstop = () => {
          if (!chunks.length) return reject(new Error('Empty video'));
          resolve(new Blob(chunks, { type: recorder.mimeType.split(';')[0] }));
        };
        recorder.start();
        const start = performance.now(), duration = scene.seconds * 1000, frameMs = 1000 / 30;
        const tick = () => {
          try {
            const elapsed = performance.now() - start;
            // The encoder is asynchronous. Stopping in the same task as a
            // late paint can discard the last frame and shorten the clip.
            // Submit the final pose once and allow a frame for capture.
            if (elapsed >= duration - frameMs) {
              stream.getVideoTracks()[0]?.requestFrame?.();
              paint(scene.seconds);
              timer = setTimeout(() => { if (recorder.state === 'recording') recorder.stop(); }, frameMs);
              return;
            }
            // Redraw still frames too, so their timestamps span the full duration.
            paint(elapsed / 1000);
            onProgress?.(elapsed / duration);
            // Count crop and colour processing towards the frame budget.
            const next = start + Math.min(elapsed + frameMs, duration - frameMs + 1);
            timer = setTimeout(tick, Math.max(0, next - performance.now()));
          } catch (error) { reject(error); }
        };
        tick();
      });
      onProgress?.(1);
      return result;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancel);
      if (recorder && recorder.state !== 'inactive') recorder.stop();
      stream?.getTracks().forEach(track => track.stop());
      release(media);
    }
  }

  window.BotoRender = Object.freeze({ preview, exportVideo, exportImage });
})();
