export type ImageEffectMode =
  | 'grayscale'
  | 'sepia'
  | 'invert'
  | 'duotone'
  | 'posterize'
  | 'threshold'
  | 'emboss'
  | 'edge'
  | 'sketch'
  | 'halftone'
  | 'pixelate'
  | 'colorize'
  | 'vignette'
  | 'grain'
  | 'blur'
  | 'sharpen'
  | 'gamma'
  | 'hue'
  | 'solarize'
  | 'protanopia'
  | 'deuteranopia'
  | 'tritanopia'
  | 'achromatopsia'
  | 'bg-flood'
  | 'bg-chroma'
  | 'bg-signature';

export interface WorkerRequest {
  id: number;
  mode: ImageEffectMode;
  width: number;
  height: number;
  buffer: ArrayBuffer;
  params?: Record<string, number | string>;
}

function clamp(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  if (Number.isNaN(n)) return [79, 70, 229];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function convolve(src: Uint8ClampedArray, w: number, h: number, kernel: number[], divisor = 1, bias = 0): Uint8ClampedArray {
  const out = new Uint8ClampedArray(src.length);
  const kSize = Math.sqrt(kernel.length) | 0;
  const half = (kSize / 2) | 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0;
      for (let ky = 0; ky < kSize; ky++) {
        const py = Math.min(h - 1, Math.max(0, y + ky - half));
        for (let kx = 0; kx < kSize; kx++) {
          const px = Math.min(w - 1, Math.max(0, x + kx - half));
          const idx = (py * w + px) * 4;
          const wt = kernel[ky * kSize + kx];
          r += src[idx] * wt;
          g += src[idx + 1] * wt;
          b += src[idx + 2] * wt;
        }
      }
      const o = (y * w + x) * 4;
      out[o] = clamp(r / divisor + bias);
      out[o + 1] = clamp(g / divisor + bias);
      out[o + 2] = clamp(b / divisor + bias);
      out[o + 3] = src[o + 3];
    }
  }
  return out;
}

function floodRemove(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  tol: number,
  feather: number,
  targetRgb?: [number, number, number],
  seedPoint?: [number, number],
  globalMode = false
) {
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0, tail = 0;

  let bg: [number, number, number];
  if (targetRgb) {
    bg = targetRgb;
  } else if (seedPoint) {
    const sx = Math.max(0, Math.min(w - 1, seedPoint[0] | 0));
    const sy = Math.max(0, Math.min(h - 1, seedPoint[1] | 0));
    const sIdx = (sy * w + sx) * 4;
    bg = [data[sIdx], data[sIdx + 1], data[sIdx + 2]];
  } else {
    bg = [data[0], data[1], data[2]];
  }
  const maxDist = tol * 4.41; // scaled 0-441 Euclidean RGB distance

  const distAt = (idx: number) => {
    const dr = data[idx] - bg[0];
    const dg = data[idx + 1] - bg[1];
    const db = data[idx + 2] - bg[2];
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };

  if (!globalMode) {
    if (seedPoint) {
      const sx = Math.max(0, Math.min(w - 1, seedPoint[0] | 0));
      const sy = Math.max(0, Math.min(h - 1, seedPoint[1] | 0));
      queue[tail++] = sy * w + sx;
    } else {
      // Seed border pixels
      for (let x = 0; x < w; x++) {
        queue[tail++] = x;
        queue[tail++] = (h - 1) * w + x;
      }
      for (let y = 1; y < h - 1; y++) {
        queue[tail++] = y * w;
        queue[tail++] = y * w + (w - 1);
      }
    }
    while (head < tail) {
      const p = queue[head++];
      if (visited[p]) continue;
      visited[p] = 1;
      const idx = p * 4;
      const d = distAt(idx);
      if (d <= maxDist) {
        data[idx + 3] = feather > 0 && d > maxDist * (1 - feather / 100)
          ? clamp(((d - maxDist * (1 - feather / 100)) / (maxDist * (feather / 100))) * data[idx + 3])
          : 0;
        const x = p % w, y = (p / w) | 0;
        if (x > 0 && !visited[p - 1]) queue[tail++] = p - 1;
        if (x < w - 1 && !visited[p + 1]) queue[tail++] = p + 1;
        if (y > 0 && !visited[p - w]) queue[tail++] = p - w;
        if (y < h - 1 && !visited[p + w]) queue[tail++] = p + w;
      }
    }
  } else {
    // Global color key removal (green screen / solid background)
    for (let i = 0; i < data.length; i += 4) {
      const d = distAt(i);
      if (d <= maxDist) {
        data[i + 3] = feather > 0 && d > maxDist * 0.7
          ? clamp(((d - maxDist * 0.7) / (maxDist * 0.3)) * data[i + 3])
          : 0;
      }
    }
  }
}

self.onmessage = (ev: MessageEvent<WorkerRequest>) => {
  const { id, mode, width, height, buffer, params = {} } = ev.data;
  const src = new Uint8ClampedArray(buffer);
  let out = src;
  const intensity = Number(params.intensity ?? 50);

  if (mode === 'grayscale' || mode === 'achromatopsia') {
    for (let i = 0; i < src.length; i += 4) {
      const l = 0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2];
      src[i] = src[i + 1] = src[i + 2] = l;
    }
  } else if (mode === 'sepia') {
    const f = intensity / 100;
    for (let i = 0; i < src.length; i += 4) {
      const r = src[i], g = src[i + 1], b = src[i + 2];
      const sr = Math.min(255, 0.393 * r + 0.769 * g + 0.189 * b);
      const sg = Math.min(255, 0.349 * r + 0.686 * g + 0.168 * b);
      const sb = Math.min(255, 0.272 * r + 0.534 * g + 0.131 * b);
      src[i] = r + (sr - r) * f;
      src[i + 1] = g + (sg - g) * f;
      src[i + 2] = b + (sb - b) * f;
    }
  } else if (mode === 'invert') {
    for (let i = 0; i < src.length; i += 4) {
      src[i] = 255 - src[i];
      src[i + 1] = 255 - src[i + 1];
      src[i + 2] = 255 - src[i + 2];
    }
  } else if (mode === 'duotone') {
    const [r1, g1, b1] = hexToRgb(String(params.color1 || '#1e1b4b'));
    const [r2, g2, b2] = hexToRgb(String(params.color2 || '#818cf8'));
    for (let i = 0; i < src.length; i += 4) {
      const t = (0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2]) / 255;
      src[i] = clamp(r1 + (r2 - r1) * t);
      src[i + 1] = clamp(g1 + (g2 - g1) * t);
      src[i + 2] = clamp(b1 + (b2 - b1) * t);
    }
  } else if (mode === 'colorize') {
    const [cr, cg, cb] = hexToRgb(String(params.color1 || '#4f46e5'));
    const mix = intensity / 100;
    for (let i = 0; i < src.length; i += 4) {
      const l = (0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2]) / 255;
      src[i] = clamp(src[i] * (1 - mix) + cr * l * mix);
      src[i + 1] = clamp(src[i + 1] * (1 - mix) + cg * l * mix);
      src[i + 2] = clamp(src[i + 2] * (1 - mix) + cb * l * mix);
    }
  } else if (mode === 'posterize') {
    const levels = Math.max(2, Math.min(16, Math.round(Number(params.levels ?? 5))));
    const step = 255 / (levels - 1);
    for (let i = 0; i < src.length; i += 4) {
      src[i] = Math.round(Math.round(src[i] / step) * step);
      src[i + 1] = Math.round(Math.round(src[i + 1] / step) * step);
      src[i + 2] = Math.round(Math.round(src[i + 2] / step) * step);
    }
  } else if (mode === 'threshold') {
    const thr = Math.round((intensity / 100) * 255);
    for (let i = 0; i < src.length; i += 4) {
      const v = 0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2] >= thr ? 255 : 0;
      src[i] = src[i + 1] = src[i + 2] = v;
    }
  } else if (mode === 'solarize') {
    const thr = Math.round((intensity / 100) * 255);
    for (let i = 0; i < src.length; i += 4) {
      if (src[i] > thr) src[i] = 255 - src[i];
      if (src[i + 1] > thr) src[i + 1] = 255 - src[i + 1];
      if (src[i + 2] > thr) src[i + 2] = 255 - src[i + 2];
    }
  } else if (mode === 'gamma') {
    const gVal = Math.max(0.2, Math.min(3.0, intensity / 40));
    const inv = 1 / gVal;
    for (let i = 0; i < src.length; i += 4) {
      src[i] = clamp(255 * Math.pow(src[i] / 255, inv));
      src[i + 1] = clamp(255 * Math.pow(src[i + 1] / 255, inv));
      src[i + 2] = clamp(255 * Math.pow(src[i + 2] / 255, inv));
    }
  } else if (mode === 'hue') {
    const angle = ((intensity - 50) / 50) * Math.PI;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const m = [
      0.213 + cos * 0.787 - sin * 0.213, 0.715 - cos * 0.715 - sin * 0.715, 0.072 - cos * 0.072 + sin * 0.928,
      0.213 - cos * 0.213 + sin * 0.143, 0.715 + cos * 0.285 + sin * 0.140, 0.072 - cos * 0.072 - sin * 0.283,
      0.213 - cos * 0.213 - sin * 0.787, 0.715 - cos * 0.715 + sin * 0.715, 0.072 + cos * 0.928 + sin * 0.072,
    ];
    for (let i = 0; i < src.length; i += 4) {
      const r = src[i], g = src[i + 1], b = src[i + 2];
      src[i] = clamp(r * m[0] + g * m[1] + b * m[2]);
      src[i + 1] = clamp(r * m[3] + g * m[4] + b * m[5]);
      src[i + 2] = clamp(r * m[6] + g * m[7] + b * m[8]);
    }
  } else if (mode === 'emboss') {
    out = convolve(src, width, height, [-2, -1, 0, -1, 1, 1, 0, 1, 2], 1, 128);
  } else if (mode === 'edge' || mode === 'sketch') {
    const gray = new Uint8ClampedArray(src.length);
    for (let i = 0; i < src.length; i += 4) {
      const l = 0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2];
      gray[i] = gray[i + 1] = gray[i + 2] = l;
      gray[i + 3] = src[i + 3];
    }
    out = convolve(gray, width, height, [-1, -1, -1, -1, 8, -1, -1, -1, -1], 1, 0);
    if (mode === 'sketch') {
      for (let i = 0; i < out.length; i += 4) {
        const v = 255 - out[i];
        out[i] = out[i + 1] = out[i + 2] = v;
      }
    }
  } else if (mode === 'sharpen') {
    const a = 0.5 + (intensity / 100) * 1.5;
    out = convolve(src, width, height, [0, -a, 0, -a, 1 + 4 * a, -a, 0, -a, 0], 1, 0);
  } else if (mode === 'blur') {
    const passes = Math.max(1, Math.min(4, Math.round(intensity / 25)));
    out = src;
    for (let p = 0; p < passes; p++) {
      out = convolve(out, width, height, [1, 2, 1, 2, 4, 2, 1, 2, 1], 16, 0);
    }
  } else if (mode === 'pixelate') {
    const block = Math.max(2, Math.round((intensity / 100) * 32));
    for (let y = 0; y < height; y += block) {
      for (let x = 0; x < width; x += block) {
        const idx = (y * width + x) * 4;
        const r = src[idx], g = src[idx + 1], b = src[idx + 2], a = src[idx + 3];
        for (let dy = 0; dy < block && y + dy < height; dy++) {
          for (let dx = 0; dx < block && x + dx < width; dx++) {
            const o = ((y + dy) * width + (x + dx)) * 4;
            src[o] = r; src[o + 1] = g; src[o + 2] = b; src[o + 3] = a;
          }
        }
      }
    }
  } else if (mode === 'halftone') {
    const cell = Math.max(4, Math.round(4 + (intensity / 100) * 14));
    const res = new Uint8ClampedArray(src.length);
    res.fill(255);
    for (let y = 0; y < height; y += cell) {
      for (let x = 0; x < width; x += cell) {
        let sum = 0, cnt = 0;
        for (let dy = 0; dy < cell && y + dy < height; dy++) {
          for (let dx = 0; dx < cell && x + dx < width; dx++) {
            const o = ((y + dy) * width + (x + dx)) * 4;
            sum += 0.299 * src[o] + 0.587 * src[o + 1] + 0.114 * src[o + 2];
            cnt++;
          }
        }
        const avg = cnt ? sum / cnt : 255;
        const rad = ((1 - avg / 255) * cell * 0.65);
        const cx = x + cell / 2, cy = y + cell / 2;
        for (let dy = 0; dy < cell && y + dy < height; dy++) {
          for (let dx = 0; dx < cell && x + dx < width; dx++) {
            const d = Math.hypot(x + dx - cx, y + dy - cy);
            const o = ((y + dy) * width + (x + dx)) * 4;
            const v = d <= rad ? 18 : 250;
            res[o] = res[o + 1] = res[o + 2] = v;
            res[o + 3] = src[o + 3];
          }
        }
      }
    }
    out = res;
  } else if (mode === 'vignette') {
    const cx = width / 2, cy = height / 2;
    const maxD = Math.hypot(cx, cy);
    const str = intensity / 100;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const d = Math.hypot(x - cx, y - cy) / maxD;
        const factor = 1 - Math.pow(d, 2.1) * str * 0.9;
        const o = (y * width + x) * 4;
        src[o] = clamp(src[o] * factor);
        src[o + 1] = clamp(src[o + 1] * factor);
        src[o + 2] = clamp(src[o + 2] * factor);
      }
    }
  } else if (mode === 'grain') {
    const amt = (intensity / 100) * 60;
    for (let i = 0; i < src.length; i += 4) {
      const n = (Math.random() - 0.5) * amt;
      src[i] = clamp(src[i] + n);
      src[i + 1] = clamp(src[i + 1] + n);
      src[i + 2] = clamp(src[i + 2] + n);
    }
  } else if (mode === 'protanopia' || mode === 'deuteranopia' || mode === 'tritanopia') {
    const mat =
      mode === 'protanopia'
        ? [0.567, 0.433, 0, 0.558, 0.442, 0, 0, 0.242, 0.758]
        : mode === 'deuteranopia'
        ? [0.625, 0.375, 0, 0.7, 0.3, 0, 0, 0.3, 0.7]
        : [0.95, 0.05, 0, 0, 0.433, 0.567, 0, 0.475, 0.525];
    for (let i = 0; i < src.length; i += 4) {
      const r = src[i], g = src[i + 1], b = src[i + 2];
      src[i] = clamp(r * mat[0] + g * mat[1] + b * mat[2]);
      src[i + 1] = clamp(r * mat[3] + g * mat[4] + b * mat[5]);
      src[i + 2] = clamp(r * mat[6] + g * mat[7] + b * mat[8]);
    }
  } else if (mode === 'bg-flood') {
    const seedX = params.seedX !== undefined ? Number(params.seedX) : undefined;
    const seedY = params.seedY !== undefined ? Number(params.seedY) : undefined;
    const targetRgb = params.color1 && params.useColor === 1 ? hexToRgb(String(params.color1)) : undefined;
    const seedPt: [number, number] | undefined = seedX !== undefined && seedY !== undefined ? [seedX, seedY] : undefined;
    floodRemove(src, width, height, Number(params.tolerance ?? 22), Number(params.feather ?? 15), targetRgb, seedPt, false);
  } else if (mode === 'bg-chroma') {
    const rgb = hexToRgb(String(params.color1 || '#00ff00'));
    floodRemove(src, width, height, Number(params.tolerance ?? 32), Number(params.feather ?? 20), rgb, undefined, true);
  } else if (mode === 'bg-signature') {
    const thr = Number(params.threshold ?? 185);
    for (let i = 0; i < src.length; i += 4) {
      const l = 0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2];
      if (l > thr) {
        src[i + 3] = 0;
      } else {
        // Darken ink crispness
        const boost = Math.max(0, l * 0.45);
        src[i] = src[i + 1] = src[i + 2] = clamp(boost);
        src[i + 3] = clamp(255 - ((l / thr) * 60));
      }
    }
  }

  const outBuf = out.buffer;
  self.postMessage({ id, width, height, buffer: outBuf }, { transfer: [outBuf] });
};
