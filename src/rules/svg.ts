import { SKELETONS, type Point, type StrokeRole } from '../skeletons.ts';
import type { Ref, Rule } from '../types.ts';

export interface LetterParams {
  waist: number;
  flatTop: number;
  bulge: number;
  gap: number;
  skew: number;
  roundness: number;
  strokeWidth: number;
  width?: number;
  jitter: number;
  cap: 'round' | 'butt' | 'square';
  join: 'round' | 'miter' | 'bevel';
  letterSpacing: number;
}

export function createRng(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DEFAULT_PARAMS: LetterParams = {
  waist: 0,
  flatTop: 0,
  bulge: 1,
  gap: 0,
  skew: 0,
  roundness: 0,
  strokeWidth: 1,
  jitter: 0,
  cap: 'round',
  join: 'round',
  letterSpacing: 0,
};

export function hashText(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function deriveParams(
  seed: number | Partial<LetterParams>,
): LetterParams {
  if (typeof seed === 'object') {
    return { ...DEFAULT_PARAMS, ...seed };
  }
  const rand = createRng(seed);
  return {
    waist: (rand() - 0.5) * 1.2,
    flatTop: rand() > 0.5 ? rand() * 0.8 : 0,
    bulge: 0.85 + rand() * 0.3,
    gap: rand() > 0.65 ? 0.12 + rand() * 0.12 : 0,
    skew: (rand() - 0.5) * 1.6,
    roundness: rand() > 0.35 ? 0.18 + rand() * 0.12 : 0,
    strokeWidth: 0.75 + rand() * 0.65,
    width: rand() > 0.7 ? 8.5 : undefined,
    jitter: rand() > 0.5 ? rand() * 0.6 : 0,
    cap: rand() > 0.5 ? 'round' : rand() > 0.5 ? 'square' : 'butt',
    join: rand() > 0.5 ? 'round' : rand() > 0.5 ? 'miter' : 'bevel',
    letterSpacing: rand() > 0.6 ? (rand() - 0.3) * 2 : 0,
  };
}

function shiftWaist(pts: Point[], waist: number): Point[] {
  const avgY = pts.reduce((acc, [, y]) => acc + y, 0) / pts.length;
  // Only shift crossbars near the vertical middle (3..7)
  if (avgY < 3 || avgY > 7) return pts;
  return pts.map(([x, y]) => [x, y + waist]);
}

function flattenTop(pts: Point[], flatTop: number): Point[] {
  if (flatTop <= 0 || pts.length < 3) return pts;
  const minY = Math.min(...pts.map(([, y]) => y));
  const out: Point[] = [];
  for (const [x, y] of pts) {
    if (Math.abs(y - minY) < 0.2) {
      out.push([x - flatTop, y], [x + flatTop, y]);
    } else {
      out.push([x, y]);
    }
  }
  return out;
}

function scaleBulge(pts: Point[], bulge: number): Point[] {
  if (bulge === 1) return pts;
  return pts.map(([x, y]) => [5 + (x - 5) * bulge, y]);
}

function trimEnds(pts: Point[], gap: number): Point[] {
  if (gap <= 0 || pts.length < 2) return pts;
  const [x1, y1] = pts[0];
  const [x2, y2] = pts[pts.length - 1];
  const next = pts.map(([x, y]) => [x, y] as Point);
  next[0] = [x1 + (x2 - x1) * gap, y1 + (y2 - y1) * gap];
  next[next.length - 1] = [x2 - (x2 - x1) * gap, y2 - (y2 - y1) * gap];
  return next;
}

const ROLE_TRANSFORM: Record<
  StrokeRole,
  (pts: Point[], p: LetterParams) => Point[]
> = {
  crossbar: (pts, p) => shiftWaist(pts, p.waist),
  arch: (pts, p) => flattenTop(pts, p.flatTop),
  bowl: (pts, p) => scaleBulge(pts, p.bulge),
  diagonal: (pts, p) => trimEnds(pts, p.gap),
  stem: (pts) => pts,
  dot: (pts) => pts,
};

function chaikin(pts: Point[], ratio: number, iterations = 2): Point[] {
  let res = pts;
  for (let i = 0; i < iterations; i++) {
    const next: Point[] = [res[0]];
    for (let j = 0; j < res.length - 1; j++) {
      const [x1, y1] = res[j];
      const [x2, y2] = res[j + 1];
      next.push([x1 + (x2 - x1) * ratio, y1 + (y2 - y1) * ratio]);
      next.push([x1 + (x2 - x1) * (1 - ratio), y1 + (y2 - y1) * (1 - ratio)]);
    }
    next.push(res[res.length - 1]);
    res = next;
  }
  return res;
}

function rotatePoint(
  [x, y]: Point,
  cx: number,
  cy: number,
  rad: number,
): Point {
  if (rad === 0) return [x, y];
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const rx = x - cx;
  const ry = y - cy;
  return [cx + rx * cos - ry * sin, cy + rx * sin + ry * cos];
}

/**
 * Transform a glyph skeleton's strokes according to `params` and optional per-glyph jitter offsets.
 */
export function transformGlyphStrokes(
  char: string,
  params: LetterParams,
  offsetX = 0,
  rawOffsetY = 0,
  angle = 0,
): Point[][] {
  const glyph = SKELETONS[char] ?? SKELETONS[char.toUpperCase()];
  if (!glyph) return [];

  const cx = glyph.width / 2 + offsetX;
  const cy = 5;

  const strokesPts = glyph.strokes.map((stroke) => {
    let pts = ROLE_TRANSFORM[stroke.role](stroke.points, params);
    pts = pts.map(([x, y]) =>
      rotatePoint([x + params.skew * (1 - y / 10) + offsetX, y], cx, cy, angle),
    );
    if (params.roundness > 0 && pts.length >= 3) {
      pts = chaikin(pts, params.roundness, 2);
    }
    return pts;
  });

  let dy = rawOffsetY;
  if (dy !== 0) {
    let gMinY = Infinity;
    let gMaxY = -Infinity;
    for (const pts of strokesPts) {
      for (const [, y] of pts) {
        if (y < gMinY) gMinY = y;
        if (y > gMaxY) gMaxY = y;
      }
    }
    const halfStroke = params.strokeWidth * 0.6;
    const minDy = Math.min(0, halfStroke - gMinY);
    const maxDy = Math.max(0, 10 - halfStroke - gMaxY);
    dy = Math.min(maxDy, Math.max(minDy, dy));
  }

  return dy === 0
    ? strokesPts
    : strokesPts.map((pts) => pts.map(([x, y]): Point => [x, y + dy]));
}

function genLetterPath(
  char: string,
  params: LetterParams,
  offsetX: number,
  rawOffsetY = 0,
  angle = 0,
  bounds?: { minX: number; maxX: number },
): string {
  const strokesPts = transformGlyphStrokes(
    char,
    params,
    offsetX,
    rawOffsetY,
    angle,
  );
  if (strokesPts.length === 0) return '';

  return strokesPts
    .map((pts) => {
      if (bounds) {
        for (const [x] of pts) {
          if (x < bounds.minX) bounds.minX = x;
          if (x > bounds.maxX) bounds.maxX = x;
        }
      }
      return pts
        .map(
          ([x, y], i) =>
            `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`,
        )
        .join(' ');
    })
    .join(' ');
}

function resolveSvg(content: string): string {
  const trimmed = content.trim();
  const normalized =
    /^<svg\b/i.test(trimmed) && !/\bxmlns\s*=/.test(trimmed)
      ? trimmed.replace(/^<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"')
      : trimmed;
  return `url("data:image/svg+xml,${encodeURIComponent(normalized)}")`;
}

export function svg(content: Ref | string): Rule<string, [string]> {
  return {
    args: [content as string],
    resolve: resolveSvg,
  };
}

function resolveSvgText(
  text: string,
  color: string,
  seed: number | Partial<LetterParams> = {},
  bg?: string,
): string {
  const chars = text
    .split('')
    .filter((c) => SKELETONS[c] ?? SKELETONS[c.toUpperCase()]);
  const params = deriveParams(seed);
  const height = 10;

  const jitter = Math.max(0, params.jitter);
  const jitterRand = createRng(
    typeof seed === 'number' ? seed ^ 0x9e3779b9 : hashText(text),
  );

  const bounds = { minX: Infinity, maxX: -Infinity };
  let cursorX = 0;
  const paths = chars
    .map((ch, index) => {
      const glyph = SKELETONS[ch] ?? SKELETONS[ch.toUpperCase()];
      const glyphW = glyph.width;
      const cellW = params.width ?? glyphW;
      const baseX = params.width ? cursorX + (cellW - glyphW) / 2 : cursorX;
      const dx = jitter > 0 ? (jitterRand() - 0.5) * 2 * jitter : 0;
      const dy = jitter > 0 ? (jitterRand() - 0.5) * 4 * jitter : 0;
      const angle = jitter > 0 ? (jitterRand() - 0.5) * 0.6 * jitter : 0;
      const d = genLetterPath(ch, params, baseX + dx, dy, angle, bounds);
      cursorX += cellW + (index < chars.length - 1 ? params.letterSpacing : 0);
      return d;
    })
    .filter(Boolean)
    .join(' ');

  const width = Math.max(10, Number(cursorX.toFixed(2)));
  const halfStroke = params.strokeWidth * 0.6;
  const hasBounds = Number.isFinite(bounds.minX);
  const vbMinX = hasBounds
    ? Number(Math.min(0, bounds.minX - halfStroke).toFixed(2))
    : 0;
  const vbMaxX = hasBounds
    ? Number(Math.max(width, bounds.maxX + halfStroke).toFixed(2))
    : width;
  const vbW = Number((vbMaxX - vbMinX).toFixed(2));
  const viewBox = `${vbMinX} 0 ${vbW} ${height}`;

  const bgRect = bg
    ? `<rect x="${vbMinX}" y="0" width="${vbW}" height="${height}" rx="1.5" fill="${bg}"/>`
    : '';
  const markup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${bgRect}<path d="${paths}" fill="none" stroke="${color}" stroke-width="${params.strokeWidth.toFixed(2)}" stroke-linecap="${params.cap}" stroke-linejoin="${params.join}"/></svg>`;

  return resolveSvg(markup);
}

export function svgText(
  text: string,
  color: Ref | string,
  seed: number | Partial<LetterParams> = {},
  bg?: Ref | string,
): Rule<
  string,
  [string, string, number | Partial<LetterParams>, string | undefined]
> {
  return {
    args: [text, color as string, seed, bg as string | undefined],
    resolve: resolveSvgText,
  };
}
