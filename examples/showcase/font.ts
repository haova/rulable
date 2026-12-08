import opentype from 'opentype.js';
import {
  createRng,
  deriveParams,
  hashText,
  transformGlyphStrokes,
  type LetterParams,
} from '../../src/rules/svg';
import { SKELETONS, type Point } from '../../src/skeletons';

const UNITS_PER_EM = 1000;
const ASCENDER = 800;
const DESCENDER = -200;
const BASELINE_Y = 7.44;
const FONT_SCALE = 110;
const MITER_LIMIT = 2.5;
const CAP_STEPS = 8;

function toFontX(x: number): number {
  return Math.round(x * FONT_SCALE);
}

function toFontY(y: number): number {
  return Math.round((BASELINE_Y - y) * FONT_SCALE);
}

function dedupePoints(pts: Point[], eps = 1e-3): Point[] {
  const out: Point[] = [];
  for (const pt of pts) {
    const prev = out[out.length - 1];
    if (!prev || Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) > eps) {
      out.push(pt);
    }
  }
  return out;
}

function unitVec(dx: number, dy: number): Point {
  const len = Math.hypot(dx, dy) || 1;
  return [dx / len, dy / len];
}

function intersectOffsetLines(
  p1: Point,
  d1: Point,
  p2: Point,
  d2: Point,
): Point | null {
  const denom = d1[0] * d2[1] - d1[1] * d2[0];
  if (Math.abs(denom) < 1e-5) return null;
  const rx = p2[0] - p1[0];
  const ry = p2[1] - p1[1];
  const t = (rx * d2[1] - ry * d2[0]) / denom;
  return [p1[0] + t * d1[0], p1[1] + t * d1[1]];
}

function appendArcPoints(
  out: Point[],
  cx: number,
  cy: number,
  a1: number,
  a2: number,
  r: number,
  ccw: boolean,
  steps: number,
) {
  let delta = a2 - a1;
  if (ccw && delta <= 0) delta += Math.PI * 2;
  if (!ccw && delta >= 0) delta -= Math.PI * 2;
  for (let i = 1; i < steps; i++) {
    const a = a1 + (delta * i) / steps;
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
}

function buildCornerPoints(
  vertex: Point,
  nPrev: Point,
  nNext: Point,
  tPrev: Point,
  tNext: Point,
  halfW: number,
  isOuter: boolean,
  join: LetterParams['join'],
  ccwArc: boolean,
): Point[] {
  const pPrev: Point = [
    vertex[0] + nPrev[0] * halfW,
    vertex[1] + nPrev[1] * halfW,
  ];
  const pNext: Point = [
    vertex[0] + nNext[0] * halfW,
    vertex[1] + nNext[1] * halfW,
  ];

  if (!isOuter) {
    const hit = intersectOffsetLines(pPrev, tPrev, pNext, tNext);
    if (
      hit &&
      Math.hypot(hit[0] - vertex[0], hit[1] - vertex[1]) <= halfW * 1.5
    ) {
      return [hit];
    }
    return [pPrev, pNext];
  }

  if (join === 'round') {
    const a1 = Math.atan2(nPrev[1], nPrev[0]);
    const a2 = Math.atan2(nNext[1], nNext[0]);
    const sweep = Math.abs(
      Math.atan2(
        nPrev[0] * nNext[1] - nPrev[1] * nNext[0],
        nPrev[0] * nNext[0] + nPrev[1] * nNext[1],
      ),
    );
    const steps = Math.max(2, Math.ceil((sweep / Math.PI) * CAP_STEPS));
    const arc: Point[] = [pPrev];
    appendArcPoints(arc, vertex[0], vertex[1], a1, a2, halfW, ccwArc, steps);
    arc.push(pNext);
    return arc;
  }

  if (join === 'miter') {
    const hit = intersectOffsetLines(pPrev, tPrev, pNext, tNext);
    if (
      hit &&
      Math.hypot(hit[0] - vertex[0], hit[1] - vertex[1]) <= halfW * MITER_LIMIT
    ) {
      return [hit];
    }
  }

  return [pPrev, pNext];
}

function expandDotContour(
  [cx, cy]: Point,
  halfW: number,
  cap: LetterParams['cap'],
): Point[] {
  if (cap === 'round') {
    const pts: Point[] = [];
    const steps = 12;
    for (let i = 0; i < steps; i++) {
      const a = (Math.PI * 2 * i) / steps;
      pts.push([cx + Math.cos(a) * halfW, cy - Math.sin(a) * halfW]);
    }
    return pts;
  }
  return [
    [cx - halfW, cy + halfW],
    [cx + halfW, cy + halfW],
    [cx + halfW, cy - halfW],
    [cx - halfW, cy - halfW],
  ];
}

function expandStrokeToContour(
  rawPts: Point[],
  strokeWidth: number,
  cap: LetterParams['cap'],
  join: LetterParams['join'],
): Point[] {
  const halfW = Math.max(0.05, strokeWidth / 2);
  const pts = dedupePoints(rawPts);
  if (pts.length === 0) return [];
  if (pts.length === 1) return expandDotContour(pts[0], halfW, cap);

  const tangents: Point[] = [];
  const normals: Point[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const t = unitVec(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    tangents.push(t);
    normals.push([-t[1], t[0]]);
  }

  const rightSide: Point[] = [
    [pts[0][0] + normals[0][0] * halfW, pts[0][1] + normals[0][1] * halfW],
  ];
  const leftSide: Point[] = [
    [pts[0][0] - normals[0][0] * halfW, pts[0][1] - normals[0][1] * halfW],
  ];

  for (let i = 1; i < pts.length - 1; i++) {
    const tPrev = tangents[i - 1];
    const tNext = tangents[i];
    const nPrev = normals[i - 1];
    const nNext = normals[i];
    const cross = tPrev[0] * tNext[1] - tPrev[1] * tNext[0];

    rightSide.push(
      ...buildCornerPoints(
        pts[i],
        nPrev,
        nNext,
        tPrev,
        tNext,
        halfW,
        cross < 0,
        join,
        false,
      ),
    );
    leftSide.push(
      ...buildCornerPoints(
        pts[i],
        [-nPrev[0], -nPrev[1]],
        [-nNext[0], -nNext[1]],
        tPrev,
        tNext,
        halfW,
        cross > 0,
        join,
        true,
      ),
    );
  }

  const last = pts[pts.length - 1];
  const nEnd = normals[normals.length - 1];
  const tEnd = tangents[tangents.length - 1];
  rightSide.push([last[0] + nEnd[0] * halfW, last[1] + nEnd[1] * halfW]);
  leftSide.push([last[0] - nEnd[0] * halfW, last[1] - nEnd[1] * halfW]);

  const contour: Point[] = [...rightSide];

  if (cap === 'square') {
    const rEnd = rightSide[rightSide.length - 1];
    const lEnd = leftSide[leftSide.length - 1];
    contour.push(
      [rEnd[0] + tEnd[0] * halfW, rEnd[1] + tEnd[1] * halfW],
      [lEnd[0] + tEnd[0] * halfW, lEnd[1] + tEnd[1] * halfW],
    );
  } else if (cap === 'round') {
    const a1 = Math.atan2(nEnd[1], nEnd[0]);
    const a2 = Math.atan2(-nEnd[1], -nEnd[0]);
    appendArcPoints(contour, last[0], last[1], a1, a2, halfW, false, CAP_STEPS);
  }

  for (let i = leftSide.length - 1; i >= 0; i--) {
    contour.push(leftSide[i]);
  }

  const first = pts[0];
  const nStart = normals[0];
  const tStart = tangents[0];
  if (cap === 'square') {
    const lStart = leftSide[0];
    const rStart = rightSide[0];
    contour.push(
      [lStart[0] - tStart[0] * halfW, lStart[1] - tStart[1] * halfW],
      [rStart[0] - tStart[0] * halfW, rStart[1] - tStart[1] * halfW],
    );
  } else if (cap === 'round') {
    const a1 = Math.atan2(-nStart[1], -nStart[0]);
    const a2 = Math.atan2(nStart[1], nStart[0]);
    appendArcPoints(
      contour,
      first[0],
      first[1],
      a1,
      a2,
      halfW,
      false,
      CAP_STEPS,
    );
  }

  return contour;
}

function addContourToPath(path: opentype.Path, contour: Point[]) {
  if (contour.length < 3) return;
  const fontPts: Point[] = contour.map(([x, y]) => [toFontX(x), toFontY(y)]);
  let area = 0;
  for (let i = 0; i < fontPts.length; i++) {
    const [x1, y1] = fontPts[i];
    const [x2, y2] = fontPts[(i + 1) % fontPts.length];
    area += x1 * y2 - x2 * y1;
  }
  if (area < 0) fontPts.reverse();

  path.moveTo(fontPts[0][0], fontPts[0][1]);
  for (let i = 1; i < fontPts.length; i++) {
    path.lineTo(fontPts[i][0], fontPts[i][1]);
  }
  path.close();
}

/**
 * Build a static OpenType (.otf) font from SKELETONS using the given svg parameters or seed.
 */
export function buildSkeletonFont(
  seed: number | Partial<LetterParams> = {},
  familyName = 'RulableCustom',
): opentype.Font {
  const params = deriveParams(seed);
  const jitter = Math.max(0, params.jitter);
  const baseSeed = typeof seed === 'number' ? seed ^ 0x9e3779b9 : 0x517cc1b7;

  const notdefGlyph = new opentype.Glyph({
    name: '.notdef',
    unicode: 0,
    advanceWidth: 500,
    path: new opentype.Path(),
  });

  const glyphs: opentype.Glyph[] = [notdefGlyph];

  for (const [ch, skeleton] of Object.entries(SKELETONS)) {
    const code = ch.codePointAt(0);
    if (code === undefined) continue;

    const cellW = params.width ?? skeleton.width;
    const baseX = params.width ? (cellW - skeleton.width) / 2 : 0;
    const advanceWidth = Math.max(
      120,
      Math.round((cellW + params.letterSpacing) * FONT_SCALE),
    );

    const path = new opentype.Path();
    if (skeleton.strokes.length > 0) {
      const rand = createRng(baseSeed ^ hashText(ch));
      const dx = jitter > 0 ? (rand() - 0.5) * 2 * jitter : 0;
      const dy = jitter > 0 ? (rand() - 0.5) * 4 * jitter : 0;
      const angle = jitter > 0 ? (rand() - 0.5) * 0.6 * jitter : 0;

      const strokes = transformGlyphStrokes(ch, params, baseX + dx, dy, angle);
      for (const strokePts of strokes) {
        const contour = expandStrokeToContour(
          strokePts,
          params.strokeWidth,
          params.cap,
          params.join,
        );
        addContourToPath(path, contour);
      }
    }

    glyphs.push(
      new opentype.Glyph({
        name:
          ch === ' '
            ? 'space'
            : `uni${code.toString(16).padStart(4, '0').toUpperCase()}`,
        unicode: code,
        advanceWidth,
        path,
      }),
    );
  }

  return new opentype.Font({
    familyName,
    styleName: 'Regular',
    unitsPerEm: UNITS_PER_EM,
    ascender: ASCENDER,
    descender: DESCENDER,
    glyphs,
  });
}
