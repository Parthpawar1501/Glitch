/**
 * GLITCH — Canvas-based algorithmic visual effects library.
 *
 * Every effect is a pure function: (ImageData) → ImageData
 * No AI, no external APIs — just math on pixels.
 */

// ─── Types ──────────────────────────────────────────────────────────────────

export type EffectId =
  | "original"
  | "pixel-sort"
  | "rgb-shift"
  | "scan-lines"
  | "posterize"
  | "thermal"
  | "edge-glow"
  | "vaporwave"
  | "glitch-blocks"
  | "noise-grain"
  | "kaleidoscope";

export interface EffectDefinition {
  id: EffectId;
  name: string;
  icon: string;
  description: string;
  color: string; // CSS color for UI accent
  apply: (src: ImageData) => ImageData;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function luminance(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function clamp(v: number, min = 0, max = 255): number {
  return v < min ? min : v > max ? max : v;
}

function copyImageData(src: ImageData): ImageData {
  const dst = new ImageData(src.width, src.height);
  dst.data.set(src.data);
  return dst;
}

function getPixel(
  data: Uint8ClampedArray,
  w: number,
  x: number,
  y: number,
): [number, number, number, number] {
  const i = (y * w + x) * 4;
  return [data[i], data[i + 1], data[i + 2], data[i + 3]];
}

function setPixel(
  data: Uint8ClampedArray,
  w: number,
  x: number,
  y: number,
  r: number,
  g: number,
  b: number,
  a = 255,
): void {
  const i = (y * w + x) * 4;
  data[i] = r;
  data[i + 1] = g;
  data[i + 2] = b;
  data[i + 3] = a;
}

// Seeded pseudo-random for deterministic "randomness" per photo
function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807 + 0) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// ─── Effect Implementations ─────────────────────────────────────────────────

/** No-op — return the image as-is */
function applyOriginal(src: ImageData): ImageData {
  return copyImageData(src);
}

/**
 * PIXEL SORT — sort pixels by luminance within each row.
 * Creates those gorgeous flowing streaks.
 */
function applyPixelSort(src: ImageData): ImageData {
  const dst = copyImageData(src);
  const { width, height, data } = dst;

  for (let y = 0; y < height; y++) {
    // Collect row pixels
    const row: { r: number; g: number; b: number; a: number; lum: number }[] =
      [];
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const r = data[i],
        g = data[i + 1],
        b = data[i + 2],
        a = data[i + 3];
      row.push({ r, g, b, a, lum: luminance(r, g, b) });
    }

    // Sort segments — only sort pixels within a certain luminance band
    // This creates the characteristic "dripping" look instead of sorting everything
    const threshold = 60;
    let segStart = -1;

    const sortSegment = (start: number, end: number) => {
      const seg = row.slice(start, end);
      seg.sort((a, b) => a.lum - b.lum);
      for (let j = 0; j < seg.length; j++) {
        row[start + j] = seg[j];
      }
    };

    for (let x = 0; x < width; x++) {
      if (row[x].lum > threshold) {
        if (segStart === -1) segStart = x;
      } else {
        if (segStart !== -1) {
          sortSegment(segStart, x);
          segStart = -1;
        }
      }
    }
    if (segStart !== -1) sortSegment(segStart, width);

    // Write back
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      data[i] = row[x].r;
      data[i + 1] = row[x].g;
      data[i + 2] = row[x].b;
      data[i + 3] = row[x].a;
    }
  }

  return dst;
}

/**
 * RGB SHIFT — offset R, G, B channels in different directions.
 * Classic chromatic aberration / anaglyph feel.
 */
function applyRgbShift(src: ImageData): ImageData {
  const dst = new ImageData(src.width, src.height);
  const { width, height } = src;
  const sData = src.data;
  const dData = dst.data;

  const shiftR = 8; // Red shifts right
  const shiftB = -8; // Blue shifts left
  const shiftGY = 4; // Green shifts down slightly

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const di = (y * width + x) * 4;

      // Red channel — shifted right
      const rx = clamp(x - shiftR, 0, width - 1);
      const ri = (y * width + rx) * 4;

      // Green channel — shifted down
      const gy = clamp(y - shiftGY, 0, height - 1);
      const gi = (gy * width + x) * 4;

      // Blue channel — shifted left
      const bx = clamp(x - shiftB, 0, width - 1);
      const bi = (y * width + bx) * 4;

      dData[di] = sData[ri]; // R
      dData[di + 1] = sData[gi + 1]; // G
      dData[di + 2] = sData[bi + 2]; // B
      dData[di + 3] = 255;
    }
  }

  return dst;
}

/**
 * SCAN LINES — horizontal CRT-style scan lines with slight color bleed.
 */
function applyScanLines(src: ImageData): ImageData {
  const dst = copyImageData(src);
  const { width, height, data } = dst;

  for (let y = 0; y < height; y++) {
    // Every 3rd line gets darkened
    const lineType = y % 3;
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;

      if (lineType === 0) {
        // Bright line — slight green tint (CRT phosphor)
        data[i] = clamp(data[i] * 1.05);
        data[i + 1] = clamp(data[i + 1] * 1.15);
        data[i + 2] = clamp(data[i + 2] * 1.05);
      } else if (lineType === 1) {
        // Normal line
      } else {
        // Dark line
        data[i] = Math.floor(data[i] * 0.5);
        data[i + 1] = Math.floor(data[i + 1] * 0.5);
        data[i + 2] = Math.floor(data[i + 2] * 0.5);
      }
    }
  }

  // Add slight vignette
  const cx = width / 2;
  const cy = height / 2;
  const maxDist = Math.sqrt(cx * cx + cy * cy);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
      const vignette = 1 - (dist / maxDist) * 0.5;
      const i = (y * width + x) * 4;
      data[i] = clamp(data[i] * vignette);
      data[i + 1] = clamp(data[i + 1] * vignette);
      data[i + 2] = clamp(data[i + 2] * vignette);
    }
  }

  return dst;
}

/**
 * POSTERIZE — reduce the color palette to sharp, flat bands.
 */
function applyPosterize(src: ImageData): ImageData {
  const dst = copyImageData(src);
  const data = dst.data;
  const levels = 5; // Number of distinct levels per channel
  const step = 255 / (levels - 1);

  for (let i = 0; i < data.length; i += 4) {
    data[i] = Math.round(Math.round(data[i] / step) * step);
    data[i + 1] = Math.round(Math.round(data[i + 1] / step) * step);
    data[i + 2] = Math.round(Math.round(data[i + 2] / step) * step);
  }

  return dst;
}

/**
 * THERMAL — map brightness to a thermal imaging color palette.
 * Cold (dark) → blue → purple → red → orange → yellow → white (bright)
 */
function applyThermal(src: ImageData): ImageData {
  const dst = new ImageData(src.width, src.height);
  const sData = src.data;
  const dData = dst.data;

  // Thermal gradient stops: [position 0-1, r, g, b]
  const gradient: [number, number, number, number][] = [
    [0.0, 10, 0, 40], // Deep navy
    [0.15, 20, 0, 120], // Dark blue
    [0.3, 100, 0, 180], // Purple
    [0.45, 180, 0, 100], // Magenta
    [0.6, 230, 30, 10], // Red
    [0.75, 255, 140, 0], // Orange
    [0.88, 255, 230, 40], // Yellow
    [1.0, 255, 255, 255], // White hot
  ];

  function thermalColor(
    t: number,
  ): [number, number, number] {
    t = clamp(t, 0, 1);
    for (let i = 0; i < gradient.length - 1; i++) {
      const [p0, r0, g0, b0] = gradient[i];
      const [p1, r1, g1, b1] = gradient[i + 1];
      if (t >= p0 && t <= p1) {
        const mix = (t - p0) / (p1 - p0);
        return [
          Math.round(r0 + (r1 - r0) * mix),
          Math.round(g0 + (g1 - g0) * mix),
          Math.round(b0 + (b1 - b0) * mix),
        ];
      }
    }
    return [255, 255, 255];
  }

  for (let i = 0; i < sData.length; i += 4) {
    const lum = luminance(sData[i], sData[i + 1], sData[i + 2]) / 255;
    const [r, g, b] = thermalColor(lum);
    dData[i] = r;
    dData[i + 1] = g;
    dData[i + 2] = b;
    dData[i + 3] = 255;
  }

  return dst;
}

/**
 * EDGE GLOW — Sobel edge detection with neon-colored edges on a dark background.
 */
function applyEdgeGlow(src: ImageData): ImageData {
  const { width, height } = src;
  const sData = src.data;
  const dst = new ImageData(width, height);
  const dData = dst.data;

  // Convert to grayscale for edge detection
  const gray = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      gray[y * width + x] = luminance(sData[i], sData[i + 1], sData[i + 2]);
    }
  }

  // Sobel kernels
  const gx = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
  const gy = [-1, -2, -1, 0, 0, 0, 1, 2, 1];

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      let sx = 0,
        sy = 0;
      for (let ky = -1; ky <= 1; ky++) {
        for (let kx = -1; kx <= 1; kx++) {
          const val = gray[(y + ky) * width + (x + kx)];
          const ki = (ky + 1) * 3 + (kx + 1);
          sx += val * gx[ki];
          sy += val * gy[ki];
        }
      }

      const magnitude = Math.min(Math.sqrt(sx * sx + sy * sy), 255);
      const norm = magnitude / 255;
      const di = (y * width + x) * 4;

      // Map edge direction to neon color (cyan → magenta → green)
      const angle = Math.atan2(sy, sx);
      const hue = ((angle + Math.PI) / (2 * Math.PI)) * 360;

      // Simple HSV → RGB with S=1, V=norm
      const h = hue / 60;
      const f = h - Math.floor(h);
      const v = norm;
      const q = v * (1 - f);
      const t = v * f;
      let r = 0,
        g = 0,
        b = 0;
      const sector = Math.floor(h) % 6;
      if (sector === 0) {
        r = v;
        g = t;
        b = 0;
      } else if (sector === 1) {
        r = q;
        g = v;
        b = 0;
      } else if (sector === 2) {
        r = 0;
        g = v;
        b = t;
      } else if (sector === 3) {
        r = 0;
        g = q;
        b = v;
      } else if (sector === 4) {
        r = t;
        g = 0;
        b = v;
      } else {
        r = v;
        g = 0;
        b = q;
      }

      // Dark background with neon edges
      const bg = 8;
      dData[di] = clamp(bg + r * 255 * 2.5);
      dData[di + 1] = clamp(bg + g * 255 * 2.5);
      dData[di + 2] = clamp(bg + b * 255 * 2.5);
      dData[di + 3] = 255;
    }
  }

  return dst;
}

/**
 * VAPORWAVE — dreamy pink/purple/teal color remapping with soft glow.
 * A E S T H E T I C
 */
function applyVaporwave(src: ImageData): ImageData {
  const dst = copyImageData(src);
  const data = dst.data;

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i],
      g = data[i + 1],
      b = data[i + 2];

    // Shift towards pink/purple in highlights, teal in shadows
    const lum = luminance(r, g, b) / 255;

    // Pink/magenta push
    r = clamp(r * 0.6 + 100 * lum + 60);
    g = clamp(g * 0.4 + 40 * lum + 20);
    b = clamp(b * 0.5 + 140 * lum + 80);

    // Teal push in shadows
    if (lum < 0.5) {
      const shadowMix = 1 - lum * 2;
      g = clamp(g + 40 * shadowMix);
      b = clamp(b + 60 * shadowMix);
    }

    // Soft contrast curve
    r = clamp(128 + (r - 128) * 1.2);
    g = clamp(128 + (g - 128) * 0.9);
    b = clamp(128 + (b - 128) * 1.1);

    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
  }

  return dst;
}

/**
 * GLITCH BLOCKS — randomly displace rectangular blocks of the image.
 * Seeded randomness so the same image always glitches the same way.
 */
function applyGlitchBlocks(src: ImageData): ImageData {
  const dst = copyImageData(src);
  const { width, height } = dst;
  const sData = src.data;
  const dData = dst.data;

  // Use image data as seed for deterministic randomness
  const seed = sData[0] * 1000 + sData[100] * 100 + sData[500] + width * height;
  const rand = seededRandom(seed);

  const numBlocks = 15 + Math.floor(rand() * 20);

  for (let n = 0; n < numBlocks; n++) {
    const bw = 20 + Math.floor(rand() * (width / 4));
    const bh = 5 + Math.floor(rand() * 30);
    const sx = Math.floor(rand() * (width - bw));
    const sy = Math.floor(rand() * (height - bh));

    // Displacement
    const dx = Math.floor((rand() - 0.5) * 60);
    const dy = Math.floor((rand() - 0.3) * 10);

    // Color channel to shift (sometimes shift just one channel)
    const channelShift = Math.floor(rand() * 4); // 0=all, 1=R, 2=G, 3=B

    for (let y = 0; y < bh; y++) {
      for (let x = 0; x < bw; x++) {
        const srcX = sx + x;
        const srcY = sy + y;
        const dstX = clamp(srcX + dx, 0, width - 1);
        const dstY = clamp(srcY + dy, 0, height - 1);

        const si = (srcY * width + srcX) * 4;
        const di = (dstY * width + dstX) * 4;

        if (channelShift === 0) {
          dData[di] = sData[si];
          dData[di + 1] = sData[si + 1];
          dData[di + 2] = sData[si + 2];
        } else {
          // Shift only one channel for extra glitchiness
          const ch = channelShift - 1;
          dData[di + ch] = sData[si + ch];
        }
      }
    }
  }

  // Add some horizontal "tear" lines
  const numTears = 3 + Math.floor(rand() * 5);
  for (let t = 0; t < numTears; t++) {
    const ty = Math.floor(rand() * height);
    const tearWidth = Math.floor(rand() * 3) + 1;
    const offset = Math.floor((rand() - 0.5) * 40);

    for (let dy = 0; dy < tearWidth && ty + dy < height; dy++) {
      for (let x = 0; x < width; x++) {
        const srcX = clamp(x - offset, 0, width - 1);
        const si = ((ty + dy) * width + srcX) * 4;
        const di = ((ty + dy) * width + x) * 4;
        dData[di] = sData[si];
        dData[di + 1] = sData[si + 1];
        dData[di + 2] = sData[si + 2];
      }
    }
  }

  return dst;
}

/**
 * NOISE GRAIN — add analog film grain texture.
 */
function applyNoiseGrain(src: ImageData): ImageData {
  const dst = copyImageData(src);
  const data = dst.data;
  const seed = data[0] * 777 + data[100] * 13 + data.length;
  const rand = seededRandom(seed);

  const intensity = 45; // Max noise amplitude

  for (let i = 0; i < data.length; i += 4) {
    const noise = (rand() - 0.5) * intensity * 2;
    data[i] = clamp(data[i] + noise);
    data[i + 1] = clamp(data[i + 1] + noise);
    data[i + 2] = clamp(data[i + 2] + noise);

    // Slight desaturation for film look
    const lum = luminance(data[i], data[i + 1], data[i + 2]);
    data[i] = clamp(data[i] * 0.85 + lum * 0.15);
    data[i + 1] = clamp(data[i + 1] * 0.85 + lum * 0.15);
    data[i + 2] = clamp(data[i + 2] * 0.85 + lum * 0.15);
  }

  return dst;
}

/**
 * KALEIDOSCOPE — mirror the image into 8-fold symmetry.
 */
function applyKaleidoscope(src: ImageData): ImageData {
  const { width, height } = src;
  const dst = new ImageData(width, height);
  const sData = src.data;
  const dData = dst.data;

  const cx = width / 2;
  const cy = height / 2;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // Convert to polar coordinates relative to center
      const dx = x - cx;
      const dy = y - cy;
      let angle = Math.atan2(dy, dx);
      const radius = Math.sqrt(dx * dx + dy * dy);

      // Fold angle into first sector (45 degrees = PI/4)
      const sector = Math.PI / 4;
      angle = Math.abs(angle);
      angle = angle % sector;
      // Mirror within sector
      if (angle > sector / 2) {
        angle = sector - angle;
      }

      // Convert back to cartesian
      const sx = Math.round(cx + radius * Math.cos(angle));
      const sy = Math.round(cy + radius * Math.sin(angle));

      const di = (y * width + x) * 4;

      if (sx >= 0 && sx < width && sy >= 0 && sy < height) {
        const si = (sy * width + sx) * 4;
        dData[di] = sData[si];
        dData[di + 1] = sData[si + 1];
        dData[di + 2] = sData[si + 2];
        dData[di + 3] = 255;
      } else {
        dData[di + 3] = 255;
      }
    }
  }

  return dst;
}

// ─── Effect Registry ────────────────────────────────────────────────────────

export const EFFECTS: EffectDefinition[] = [
  {
    id: "original",
    name: "ORIGINAL",
    icon: "◉",
    description: "No processing — raw capture",
    color: "#888888",
    apply: applyOriginal,
  },
  {
    id: "pixel-sort",
    name: "PIXEL SORT",
    icon: "▥",
    description: "Sort pixels by luminance",
    color: "#00f0ff",
    apply: applyPixelSort,
  },
  {
    id: "rgb-shift",
    name: "RGB SHIFT",
    icon: "◎",
    description: "Chromatic aberration",
    color: "#ff3366",
    apply: applyRgbShift,
  },
  {
    id: "scan-lines",
    name: "SCAN LINES",
    icon: "≡",
    description: "CRT monitor effect",
    color: "#33ff88",
    apply: applyScanLines,
  },
  {
    id: "posterize",
    name: "POSTERIZE",
    icon: "◧",
    description: "Reduced color palette",
    color: "#ffaa00",
    apply: applyPosterize,
  },
  {
    id: "thermal",
    name: "THERMAL",
    icon: "◆",
    description: "Heat vision mapping",
    color: "#ff4400",
    apply: applyThermal,
  },
  {
    id: "edge-glow",
    name: "EDGE GLOW",
    icon: "◇",
    description: "Neon edge detection",
    color: "#aa00ff",
    apply: applyEdgeGlow,
  },
  {
    id: "vaporwave",
    name: "VAPORWAVE",
    icon: "♦",
    description: "A E S T H E T I C",
    color: "#ff66cc",
    apply: applyVaporwave,
  },
  {
    id: "glitch-blocks",
    name: "GLITCH",
    icon: "▦",
    description: "Random block displacement",
    color: "#00ff88",
    apply: applyGlitchBlocks,
  },
  {
    id: "noise-grain",
    name: "NOISE",
    icon: "░",
    description: "Analog film grain",
    color: "#ccbbaa",
    apply: applyNoiseGrain,
  },
  {
    id: "kaleidoscope",
    name: "KALEIDOSCOPE",
    icon: "✦",
    description: "Mirror symmetry",
    color: "#ff00ff",
    apply: applyKaleidoscope,
  },
];

export const EFFECT_MAP: Record<EffectId, EffectDefinition> = Object.fromEntries(
  EFFECTS.map((e) => [e.id, e]),
) as Record<EffectId, EffectDefinition>;

// ─── Apply Effect to an Image URL ──────────────────────────────────────────

/**
 * Load an image from a data URL, apply an effect, return a new data URL.
 * Uses an offscreen canvas for processing.
 */
export async function applyEffectToUrl(
  imageSrc: string,
  effectId: EffectId,
): Promise<string> {
  if (effectId === "original") return imageSrc;

  const effect = EFFECT_MAP[effectId];
  if (!effect) return imageSrc;

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      // Use a smaller size for processing if the image is very large
      const maxDim = 800;
      let w = img.naturalWidth;
      let h = img.naturalHeight;

      if (w > maxDim || h > maxDim) {
        const scale = maxDim / Math.max(w, h);
        w = Math.round(w * scale);
        h = Math.round(h * scale);
      }

      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d")!;

      // Draw original
      ctx.drawImage(img, 0, 0, w, h);

      // Get pixels
      const srcData = ctx.getImageData(0, 0, w, h);

      // Apply effect
      const dstData = effect.apply(srcData);

      // Write back
      ctx.putImageData(dstData, 0, 0);

      resolve(canvas.toDataURL("image/jpeg", 0.92));
    };

    img.onerror = () => reject(new Error(`Failed to load image for effect: ${effectId}`));
    img.src = imageSrc;
  });
}

/**
 * Generate a small preview thumbnail for an effect using a given source image.
 */
export async function generateEffectPreview(
  imageSrc: string,
  effectId: EffectId,
  size = 80,
): Promise<string> {
  if (effectId === "original") {
    // Just resize for thumbnail
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d")!;
        // Center crop
        const scale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
        const sw = size / scale;
        const sh = size / scale;
        const sx = (img.naturalWidth - sw) / 2;
        const sy = (img.naturalHeight - sh) / 2;
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = () => resolve(imageSrc);
      img.src = imageSrc;
    });
  }

  const effect = EFFECT_MAP[effectId];
  if (!effect) return imageSrc;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d")!;

      // Center crop onto small canvas
      const scale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
      const sw = size / scale;
      const sh = size / scale;
      const sx = (img.naturalWidth - sw) / 2;
      const sy = (img.naturalHeight - sh) / 2;
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, size, size);

      // Apply effect
      const srcData = ctx.getImageData(0, 0, size, size);
      const dstData = effect.apply(srcData);
      ctx.putImageData(dstData, 0, 0);

      resolve(canvas.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => resolve(imageSrc);
    img.src = imageSrc;
  });
}
