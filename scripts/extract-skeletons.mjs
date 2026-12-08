#!/usr/bin/env node
/**
 * One-off script to extract single-line glyph skeletons (strokes, width, height, anchors)
 * from a UFO (.ufo/glyphs) directory and normalize them onto a 0..10 SVG grid.
 *
 * Usage:
 *   node scripts/extract-skeletons.mjs [path-to-.ufo/glyphs] [out.ts]
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_URL = 'https://github.com/isdat-type/Relief-SingleLine.git';
const ROOT_DIR = fileURLToPath(new URL('..', import.meta.url));
const DEFAULT_OUT_FILE = path.resolve(ROOT_DIR, 'src/skeletons.ts');
const DEFAULT_CLONE_DIR = path.join(os.tmpdir(), 'Relief-SingleLine');

function findGlyphsDir(dir, depth = 0, matches = []) {
  if (depth > 4 || !fs.existsSync(dir)) return matches;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (
      !entry.isDirectory() ||
      entry.name === '.git' ||
      entry.name === 'node_modules'
    ) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.name.endsWith('.ufo')) {
      const glyphs = path.join(full, 'glyphs');
      if (
        fs.existsSync(path.join(glyphs, 'A_.glif')) &&
        fs.existsSync(path.join(glyphs, 'zero.glif'))
      ) {
        matches.push(glyphs);
      }
      continue;
    }
    findGlyphsDir(full, depth + 1, matches);
  }
  return matches;
}

function resolveGlyphsDir(argDir) {
  if (argDir) {
    const resolved = path.resolve(argDir);
    if (!fs.existsSync(resolved)) {
      console.error(`Glyphs directory not found: ${resolved}`);
      process.exit(1);
    }
    return resolved;
  }

  let matches = findGlyphsDir(DEFAULT_CLONE_DIR);
  if (matches.length === 0) {
    if (fs.existsSync(DEFAULT_CLONE_DIR)) {
      fs.rmSync(DEFAULT_CLONE_DIR, { recursive: true, force: true });
    }
    console.log(`Cloning ${REPO_URL} into ${DEFAULT_CLONE_DIR}...`);
    const result = spawnSync(
      'git',
      ['clone', '--depth', '1', REPO_URL, DEFAULT_CLONE_DIR],
      {
        stdio: 'inherit',
      },
    );
    if (result.error || result.status !== 0) {
      console.error('Failed to clone Relief-SingleLine repository.');
      process.exit(result.status ?? 1);
    }
    matches = findGlyphsDir(DEFAULT_CLONE_DIR);
  }

  if (matches.length === 0) {
    console.error(
      `Could not locate a .ufo/glyphs directory inside ${DEFAULT_CLONE_DIR}`,
    );
    process.exit(1);
  }

  return (
    matches.find((m) => /regular/i.test(m)) ??
    matches.find((m) => !/ornament/i.test(m)) ??
    matches[0]
  );
}

const glyphsDir = resolveGlyphsDir(process.argv[2]);
const outFile = process.argv[3]
  ? path.resolve(process.argv[3])
  : DEFAULT_OUT_FILE;

const SYMBOL_NAMES = {
  '○': 'circle',
  '□': 'uni25A1',
  '△': 'uni25B3',
  '◇': 'uni25C7',
  '←': 'arrowleft',
  '→': 'arrowright',
  '↑': 'arrowup',
  '↓': 'arrowdown',
  '+': 'plus',
  '-': 'hyphen',
  '*': 'asterisk',
  '&': 'ampersand',
  ' ': 'space',
};
const TARGET_CHARS = [
  ...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
  ...Object.keys(SYMBOL_NAMES),
];
const DIGIT_NAMES = {
  0: 'zero',
  1: 'one',
  2: 'two',
  3: 'three',
  4: 'four',
  5: 'five',
  6: 'six',
  7: 'seven',
  8: 'eight',
  9: 'nine',
};

function glifFilename(char, glyphMap) {
  if (SYMBOL_NAMES[char])
    return glyphMap[SYMBOL_NAMES[char]] ?? `${SYMBOL_NAMES[char]}.glif`;
  if (char >= 'A' && char <= 'Z') return `${char}_.glif`;
  if (DIGIT_NAMES[char]) return `${DIGIT_NAMES[char]}.glif`;
  return `${char}.glif`;
}

function cubicBezier(p0, p1, p2, p3, t) {
  const mt = 1 - t;
  return [
    mt * mt * mt * p0[0] +
      3 * mt * mt * t * p1[0] +
      3 * mt * t * t * p2[0] +
      t * t * t * p3[0],
    mt * mt * mt * p0[1] +
      3 * mt * mt * t * p1[1] +
      3 * mt * t * t * p2[1] +
      t * t * t * p3[1],
  ];
}

function loadGlyphMap(dir) {
  const map = {};
  const plistPath = path.join(dir, 'contents.plist');
  if (!fs.existsSync(plistPath)) return map;
  const plist = fs.readFileSync(plistPath, 'utf8');
  const pairRegex = /<key>([^<]+)<\/key>\s*<string>([^<]+)<\/string>/g;
  let match;
  while ((match = pairRegex.exec(plist)) !== null) {
    map[match[1]] = match[2];
  }
  return map;
}

function parseGlif(xml, dir, glyphMap, seen = new Set()) {
  const advanceMatch = xml.match(/<advance\s+width="([^"]+)"/);
  const advanceWidth = advanceMatch ? parseFloat(advanceMatch[1]) : 600;

  const anchors = {};
  const anchorRegex = /<anchor\s+([^>]+)\/>/g;
  let aMatch;
  while ((aMatch = anchorRegex.exec(xml)) !== null) {
    const attrs = aMatch[1];
    const name = attrs.match(/name="([^"]+)"/)?.[1];
    const x = parseFloat(attrs.match(/x="([^"]+)"/)?.[1] ?? 'NaN');
    const y = parseFloat(attrs.match(/y="([^"]+)"/)?.[1] ?? 'NaN');
    if (name && !Number.isNaN(x) && !Number.isNaN(y)) {
      anchors[name] = [x, y];
    }
  }

  const contours = [];
  const contourRegex = /<contour>([\s\S]*?)<\/contour>/g;
  let cMatch;
  while ((cMatch = contourRegex.exec(xml)) !== null) {
    const pts = [];
    const offcurves = [];
    const pointRegex = /<point\s+([^>]+)\/>/g;
    let pMatch;
    while ((pMatch = pointRegex.exec(cMatch[1])) !== null) {
      const attrs = pMatch[1];
      const x = parseFloat(attrs.match(/x="([^"]+)"/)?.[1] ?? 'NaN');
      const y = parseFloat(attrs.match(/y="([^"]+)"/)?.[1] ?? 'NaN');
      const type = attrs.match(/type="([^"]+)"/)?.[1];
      if (Number.isNaN(x) || Number.isNaN(y)) continue;

      if (!type || type === 'offcurve') {
        offcurves.push([x, y]);
      } else if (type === 'curve' && offcurves.length === 2 && pts.length > 0) {
        const p0 = pts[pts.length - 1];
        const [p1, p2] = offcurves;
        const p3 = [x, y];
        for (const t of [0.25, 0.5, 0.75, 1]) {
          pts.push(cubicBezier(p0, p1, p2, p3, t));
        }
        offcurves.length = 0;
      } else {
        offcurves.length = 0;
        pts.push([x, y]);
      }
    }
    if (pts.length >= 2) contours.push(pts);
  }

  const compRegex = /<component\s+([^>]+)\/>/g;
  let compMatch;
  while ((compMatch = compRegex.exec(xml)) !== null) {
    const attrs = compMatch[1];
    const base = attrs.match(/base="([^"]+)"/)?.[1];
    if (!base || seen.has(base)) continue;
    const filename = glyphMap[base] ?? `${base}.glif`;
    const compPath = path.join(dir, filename);
    if (!fs.existsSync(compPath)) continue;

    const xOffset = parseFloat(attrs.match(/xOffset="([^"]+)"/)?.[1] ?? '0');
    const yOffset = parseFloat(attrs.match(/yOffset="([^"]+)"/)?.[1] ?? '0');
    const xScale = parseFloat(attrs.match(/xScale="([^"]+)"/)?.[1] ?? '1');
    const yScale = parseFloat(attrs.match(/yScale="([^"]+)"/)?.[1] ?? '1');

    const nextSeen = new Set(seen);
    nextSeen.add(base);
    const compXml = fs.readFileSync(compPath, 'utf8');
    const compParsed = parseGlif(compXml, dir, glyphMap, nextSeen);
    for (const c of compParsed.contours) {
      contours.push(
        c.map(([x, y]) => [x * xScale + xOffset, y * yScale + yOffset]),
      );
    }
  }

  return { advanceWidth, anchors, contours };
}

function classifyStroke(pts) {
  if (pts.length <= 1) return 'dot';
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  }
  if (len < 0.8) return 'dot';
  if (pts.length === 2) {
    const dx = Math.abs(pts[1][0] - pts[0][0]);
    const dy = Math.abs(pts[1][1] - pts[0][1]);
    if (dy <= 0.6 && dx > 0.8) return 'crossbar';
    if (dx <= 0.6 && dy > 0.8) return 'stem';
    return 'diagonal';
  }
  if (pts.length <= 5) {
    const minSeg = Math.min(
      ...pts
        .slice(1)
        .map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])),
    );
    if (minSeg > 1.2) {
      const hasDiagonal = pts.slice(1).some((p, i) => {
        const dx = Math.abs(p[0] - pts[i][0]);
        const dy = Math.abs(p[1] - pts[i][1]);
        return dx > 0.6 && dy > 0.6;
      });
      if (hasDiagonal) return 'arch';
    }
  }
  return 'bowl';
}

function normalizeGlyph(
  { advanceWidth, anchors, contours },
  minY,
  maxY,
  targetHeight = 10,
  padding = 1,
) {
  const h = maxY - minY || 1;
  const scale = (targetHeight - padding * 2) / h;
  const norm = ([x, y]) => [
    Number((x * scale).toFixed(2)),
    Number((targetHeight - ((y - minY) * scale + padding)).toFixed(2)),
  ];

  const normAnchors = {};
  for (const [name, pt] of Object.entries(anchors)) {
    normAnchors[name] = norm(pt);
  }

  const strokes = contours.map((c) => {
    const points = c.map(norm);
    return { role: classifyStroke(points), points };
  });

  return {
    width: Number((advanceWidth * scale).toFixed(2)),
    height: targetHeight,
    anchors: normAnchors,
    strokes,
  };
}

const glyphMap = loadGlyphMap(glyphsDir);
const rawGlyphs = [];
let globalMinY = Infinity;
let globalMaxY = -Infinity;

for (const ch of TARGET_CHARS) {
  const file = path.join(glyphsDir, glifFilename(ch, glyphMap));
  if (!fs.existsSync(file)) continue;
  const xml = fs.readFileSync(file, 'utf8');
  const parsed = parseGlif(xml, glyphsDir, glyphMap);
  if (parsed.contours.length === 0 && ch !== ' ') continue;

  for (const c of parsed.contours) {
    for (const [, y] of c) {
      if (y < globalMinY) globalMinY = y;
      if (y > globalMaxY) globalMaxY = y;
    }
  }
  rawGlyphs.push([ch, parsed]);
}

const skeletons = {};
for (const [ch, parsed] of rawGlyphs) {
  skeletons[ch] = normalizeGlyph(parsed, globalMinY, globalMaxY);
}

const output = `// Base glyph skeletons from Relief SingleLine (SIL Open Font License 1.0)
export type Point = [number, number];
export type StrokeRole = 'stem' | 'crossbar' | 'bowl' | 'arch' | 'diagonal' | 'dot';
export interface Stroke {
  role: StrokeRole;
  points: Point[];
}
export interface Glyph {
  width: number;
  height: number;
  anchors: Record<string, Point>;
  strokes: Stroke[];
}

export const SKELETONS: Record<string, Glyph> = ${JSON.stringify(skeletons, null, 2)};
`;

fs.writeFileSync(outFile, output, 'utf8');
console.log(`Extracted ${Object.keys(skeletons).length} glyphs -> ${outFile}`);
