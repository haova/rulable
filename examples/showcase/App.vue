<script setup lang="ts">
import {
  computed,
  onMounted,
  onUnmounted,
  reactive,
  ref,
  watch,
  watchEffect,
} from 'vue';
import { createStyle } from '../../src/core';
import { toCSS } from '../../src/css';
import { resolve } from '../../src/resolve';
import {
  color,
  colorMix,
  content,
  contrastColor,
  harmony,
  inherit,
  leading,
  list,
  ratio,
  scale,
  surface,
  svgText,
  tracking,
  WCAG_CONTRAST,
} from '../../src/index';
import {
  COLOR_HARMONY,
  Color,
  type ColorHarmony,
  type ColorValue,
  contrastRatio,
  resolveColor,
  resolveColorMix,
  resolveContent,
  resolveContrastColor,
  resolveHarmony,
  resolveSurface,
} from '../../src/rules/color';
import OklchColorWheel from './OklchColorWheel.vue';
import { buildSkeletonFont } from './font';

type Mode = 'light' | 'dark';

const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
const systemDark = ref(mediaQuery.matches);
const themeOverride = ref<Mode | null>(null);
const tintByTheme = reactive<Record<Mode, boolean>>({
  light: false,
  dark: false,
});
const selectedHarmony = ref<ColorHarmony | 'none'>('none');
const harmonyOptions = Object.keys(COLOR_HARMONY) as ColorHarmony[];
const colorMode = computed<Mode>(
  () => themeOverride.value ?? (systemDark.value ? 'dark' : 'light'),
);

const basePrimary = ref('#2dd4bf');
const initialSurface = resolveSurface(colorMode.value);
const initialContent = resolveContent(colorMode.value);

const colors = reactive({
  primary: resolveContrastColor(basePrimary.value, initialSurface, 0.5),
  surface: initialSurface,
  panel: resolveColorMix(initialSurface, initialContent, 0.05),
  content: initialContent,
  muted: resolveColorMix(initialSurface, initialContent, 0.5),
  border: resolveColorMix(initialSurface, initialContent, 0.14),
});

watch(
  [basePrimary, colorMode, () => tintByTheme.light, () => tintByTheme.dark],
  () => {
    const enabled = tintByTheme[colorMode.value];
    const baseSurface = resolveSurface(
      colorMode.value,
      undefined,
      enabled ? basePrimary.value : undefined,
    );
    colors.primary = resolveContrastColor(basePrimary.value, baseSurface, 0.5);
    const tint = enabled ? colors.primary : undefined;
    colors.surface = resolveSurface(colorMode.value, undefined, tint);
    colors.content = resolveContent(colorMode.value, undefined, tint);
  },
);

watch(
  () => colors.surface,
  (surface) => {
    colors.primary = resolveContrastColor(basePrimary.value, surface, 0.5);
  },
);

watch([() => colors.surface, () => colors.content], ([surface, content]) => {
  colors.panel = resolveColorMix(surface, content, mixAmounts.panel);
  colors.muted = resolveColorMix(surface, content, mixAmounts.muted);
  colors.border = resolveColorMix(surface, content, mixAmounts.border);
});

const pickers = [
  { key: 'surface', cssVar: '--color-surface' },
  { key: 'content', cssVar: '--color-content' },
  { key: 'panel', cssVar: '--color-panel' },
  { key: 'border', cssVar: '--color-border' },
  { key: 'muted', cssVar: '--color-muted' },
] as const;

const harmonyColors = computed(() => {
  if (selectedHarmony.value === 'none') return [];
  return Object.entries(
    resolveHarmony(colors.primary, selectedHarmony.value),
  ).map(([name, value]) => ({
    key: `accent-${name}`,
    value,
  }));
});

const contrastPairs = [
  { fg: 'content', bg: 'surface' },
  { fg: 'primary', bg: 'surface' },
  { fg: 'surface', bg: 'primary' },
  { fg: 'content', bg: 'panel' },
  { fg: 'primary', bg: 'panel' },
  { fg: 'muted', bg: 'surface' },
] as const;

type ColorKey = keyof typeof colors;

function previewContrast(fgKey: ColorKey, bgKey: ColorKey) {
  const lightness = (value: ColorValue) => Color.from(value)?.l ?? 0;
  const deltaL = Number(
    contrastRatio(lightness(colors[fgKey]), lightness(colors[bgKey])).toFixed(
      2,
    ),
  );
  const rank =
    deltaL >= WCAG_CONTRAST.AAA
      ? 'AAA'
      : deltaL >= WCAG_CONTRAST.AA
        ? 'AA'
        : deltaL >= WCAG_CONTRAST.AA_LARGE
          ? 'AA Large'
          : 'Fail';
  return { deltaL: deltaL.toFixed(2), rank };
}

const typeSamples = [
  {
    varName: '--type-size-display',
    className: 'type-display',
    label: 'Display',
  },
  { varName: '--type-size-title', className: 'type-title', label: 'Title' },
  {
    varName: '--type-size-section',
    className: 'type-section',
    label: 'Section',
  },
  { varName: '--type-size-item', className: 'type-item', label: 'Item' },
  { varName: '--type-size-body', className: 'type-body', label: 'Body' },
  { varName: '--type-caption', className: 'type-caption', label: 'Caption' },
];

const spacingBase = '0.25rem';
const spacingRatio = 2;
const spacingSizes = ['tiny', 'small', 'medium', 'large', 'huge'];

const typeCaption = '0.875rem';
const typeSizeBase = '1rem';
const typeSizeStep = 0.25;
const typeSizeNames = ['body', 'item', 'section', 'title', 'display'];
const typeFamilies = {
  family: ['Inter', 'system-ui', 'sans-serif'],
  heading: ['Fraunces', 'Georgia', 'serif'],
  mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
};

const radiusBase = '0.25rem';
const radiusRatio = 2;
const radiusSizes = ['sm', 'md', 'lg'];

const mixAmounts = {
  panel: 0.05,
  muted: 0.5,
  border: 0.14,
} as const;

const contrastTargetDeltaL = 0.5;

type TypeScriptLocale = 'en' | 'vi' | 'ja' | 'zh';

const TYPE_SAMPLES: Record<
  TypeScriptLocale,
  {
    label: string;
    lines: [string, string];
    leadingBase: number;
    leadingMin: number;
  }
> = {
  en: {
    label: 'EN',
    lines: ['Coherent by rule.', 'Expressive by theme.'],
    leadingBase: 1.6,
    leadingMin: 1.05,
  },
  vi: {
    label: 'VI',
    lines: ['Mạch lạc theo quy tắc.', 'Biểu cảm theo chủ đề Ắ, Ề, Ỗ, Ự.'],
    leadingBase: 1.65,
    leadingMin: 1.15,
  },
  ja: {
    label: '日本語',
    lines: ['ルールで一貫性を保つ。', 'テーマで表現力を引き出す。'],
    leadingBase: 1.7,
    leadingMin: 1.2,
  },
  zh: {
    label: '中文',
    lines: ['以規則保持一致。', '以主題展現風格表現。'],
    leadingBase: 1.75,
    leadingMin: 1.2,
  },
};

const typeLocale = ref<TypeScriptLocale>('en');
const typeLeadingBase = ref(TYPE_SAMPLES.en.leadingBase);
const typeLeadingMin = ref(TYPE_SAMPLES.en.leadingMin);
const typeTrackingBase = ref(0);
const typeTrackingSlope = ref(0.018);
const typeUppercase = ref(false);

function selectTypeLocale(locale: TypeScriptLocale) {
  typeLocale.value = locale;
  const preset = TYPE_SAMPLES[locale];
  typeLeadingBase.value = preset.leadingBase;
  typeLeadingMin.value = preset.leadingMin;
}

function resetTypography() {
  selectTypeLocale('en');
  typeTrackingBase.value = 0;
  typeTrackingSlope.value = 0.018;
  typeUppercase.value = false;
}

watch(typeUppercase, (isUpper) => {
  typeTrackingBase.value = isUpper ? 0.05 : 0;
  typeLeadingMin.value = isUpper
    ? Math.max(1.0, TYPE_SAMPLES[typeLocale.value].leadingMin - 0.05)
    : TYPE_SAMPLES[typeLocale.value].leadingMin;
});

const breakpoints = [
  { name: 'mobile', value: '40rem' },
  { name: 'tablet', value: '50rem' },
  { name: 'desktop', value: '62.5rem' },
  { name: 'wide', value: '78.125rem' },
];

function buildPalette(
  p: string,
  s: string,
  c: string,
  panelColor?: string,
  m?: string,
  b?: string,
) {
  return {
    primary: p,
    ...(selectedHarmony.value !== 'none'
      ? { accent: harmony('$.color.primary', selectedHarmony.value) }
      : {}),
    surface: s,
    panel:
      panelColor ??
      colorMix('$.color.surface', '$.color.content', mixAmounts.panel),
    content: c,
    muted:
      m ?? colorMix('$.color.surface', '$.color.content', mixAmounts.muted),
    border:
      b ?? colorMix('$.color.surface', '$.color.content', mixAmounts.border),
  };
}

let liveStyle: HTMLStyleElement | null = null;

function ensureLiveStyle() {
  if (liveStyle) return liveStyle;
  liveStyle = document.createElement('style');
  liveStyle.id = 'rulable-live';
  document.head.appendChild(liveStyle);
  return liveStyle;
}

const onSystemChange = (event: MediaQueryListEvent) => {
  systemDark.value = event.matches;
};

const drawerOpen = ref(false);
const codeSnippet = computed(() => {
  const list = (items: readonly string[]) =>
    `[${items.map((item) => `'${item}'`).join(', ')}]`;

  const formatColorBlock = (mode: Mode) => {
    const enabled = tintByTheme[mode];
    const tintArg = enabled ? ', undefined, selectedColor' : '';
    const baseSurface = resolveSurface(
      mode,
      undefined,
      enabled ? basePrimary.value : undefined,
    );
    const autoPrimary = resolveContrastColor(
      basePrimary.value,
      baseSurface,
      contrastTargetDeltaL,
    );
    const tint = enabled ? autoPrimary : undefined;
    const autoSurface = resolveSurface(mode, undefined, tint);
    const autoContent = resolveContent(mode, undefined, tint);
    const autoPanel = resolveColorMix(
      autoSurface,
      autoContent,
      mixAmounts.panel,
    );
    const autoMuted = resolveColorMix(
      autoSurface,
      autoContent,
      mixAmounts.muted,
    );
    const autoBorder = resolveColorMix(
      autoSurface,
      autoContent,
      mixAmounts.border,
    );

    const isActive = colorMode.value === mode;
    const surfaceLine =
      isActive && String(colors.surface) !== String(autoSurface)
        ? `'${colors.surface}'`
        : `surface('${mode}'${tintArg})`;
    const contentLine =
      isActive && String(colors.content) !== String(autoContent)
        ? `'${colors.content}'`
        : `content('${mode}'${tintArg})`;
    const primaryLine =
      isActive && String(colors.primary) !== String(autoPrimary)
        ? `'${colors.primary}'`
        : `contrastColor(selectedColor, '$.color.surface', ${contrastTargetDeltaL})`;
    const panelLine =
      isActive && String(colors.panel) !== String(autoPanel)
        ? `'${colors.panel}'`
        : `colorMix('$.color.surface', '$.color.content', ${mixAmounts.panel})`;
    const mutedLine =
      isActive && String(colors.muted) !== String(autoMuted)
        ? `'${colors.muted}'`
        : `colorMix('$.color.surface', '$.color.content', ${mixAmounts.muted})`;
    const borderLine =
      isActive && String(colors.border) !== String(autoBorder)
        ? `'${colors.border}'`
        : `colorMix('$.color.surface', '$.color.content', ${mixAmounts.border})`;

    const harmonyLine =
      selectedHarmony.value === 'none'
        ? ''
        : `\n      accent: harmony('$.color.primary', '${selectedHarmony.value}'),`;

    return `    color: {
      surface: ${surfaceLine},
      content: ${contentLine},
      primary: ${primaryLine},${harmonyLine}
      panel: ${panelLine},
      muted: ${mutedLine},
      border: ${borderLine},
    },`;
  };

  const imports = [
    'colorMix',
    'content',
    'contrastColor',
    ...(selectedHarmony.value !== 'none' ? ['harmony'] : []),
    'inherit',
    'leading',
    'list',
    'presetRulable',
    'ratio',
    'scale',
    'surface',
    'svgText',
    'tracking',
  ].sort();

  const activeFamily = fontApplied.value
    ? ['RulableCustom', ...typeFamilies.family]
    : typeFamilies.family;
  const activeHeading = fontApplied.value
    ? ['RulableCustom', ...typeFamilies.heading]
    : typeFamilies.heading;

  return `import {
${imports.map((name) => `  ${name},`).join('\n')}
} from 'rulable';

const selectedColor = '${basePrimary.value}';

presetRulable({
  light: {
    asset: {
      logo: ${logoSnippet.value},
    },
${formatColorBlock('light')}
    spacing: ratio('${spacingBase}', ${spacingRatio}, ${list(spacingSizes)}),
    type: {
      caption: '${typeCaption}',
      size: scale('${typeSizeBase}', ${typeSizeStep}, ${list(typeSizeNames)}),
      leading: leading('$.type.size', {
        base: ${typeLeadingBase.value},
        min: ${typeLeadingMin.value},
        baseTracking: '${typeTrackingBase.value}em',
      }),
      tracking: tracking('$.type.size', {
        base: '${typeTrackingBase.value}em',
        slope: '${typeTrackingSlope.value}em',
      }),
      family: list(${JSON.stringify(activeFamily)}),
      heading: list(${JSON.stringify(activeHeading)}),
      mono: list(${JSON.stringify(typeFamilies.mono)}),
    },
    radius: ratio('${radiusBase}', ${radiusRatio}, ${list(radiusSizes)}),
  },
  dark: inherit('$light', {
    asset: {
      logo: ${logoSnippet.value},
    },
${formatColorBlock('dark')}
  }),
})`;
});

onMounted(() => mediaQuery.addEventListener('change', onSystemChange));
onUnmounted(() => mediaQuery.removeEventListener('change', onSystemChange));
const logoText = ref('RULABLE');
const logoSeed = ref(42);
const logoMode = ref<'params' | 'seed'>('params');
const defaultLogoParams = {
  waist: 0,
  flatTop: 0,
  bulge: 1,
  gap: 0,
  skew: 0,
  roundness: 0,
  strokeWidth: 1,
  width: undefined as number | undefined,
  jitter: 0,
  cap: 'round' as 'round' | 'butt' | 'square',
  join: 'round' as 'round' | 'miter' | 'bevel',
  letterSpacing: 0,
};

const logoParams = reactive({ ...defaultLogoParams });

const logoSnippet = computed(() => {
  if (logoMode.value === 'seed') {
    return `svgText('${logoText.value}', '$.color.primary', ${logoSeed.value})`;
  }
  const overrides = Object.fromEntries(
    Object.entries(logoParams).filter(
      ([key, val]) =>
        val !== defaultLogoParams[key as keyof typeof defaultLogoParams],
    ),
  );
  return Object.keys(overrides).length > 0
    ? `svgText('${logoText.value}', '$.color.primary', ${JSON.stringify(overrides)})`
    : `svgText('${logoText.value}', '$.color.primary')`;
});

function randomizeLogoParams() {
  const r = (min: number, max: number, step: number) =>
    Number(
      (Math.round((min + Math.random() * (max - min)) / step) * step).toFixed(
        2,
      ),
    );
  logoParams.waist = r(-1, 1, 0.1);
  logoParams.flatTop = Math.random() > 0.5 ? r(0.1, 1, 0.1) : 0;
  logoParams.bulge = r(0.7, 1.3, 0.05);
  logoParams.gap = Math.random() > 0.6 ? r(0.05, 0.25, 0.02) : 0;
  logoParams.skew = r(-1.2, 1.2, 0.1);
  logoParams.roundness = Math.random() > 0.4 ? r(0.1, 0.3, 0.02) : 0;
  logoParams.strokeWidth = r(0.6, 1.6, 0.1);
  logoParams.width = Math.random() > 0.5 ? r(7, 10, 0.5) : undefined;
  logoParams.jitter = Math.random() > 0.5 ? r(0.2, 1.2, 0.1) : 0;
  logoParams.cap = (['round', 'butt', 'square'] as const)[
    Math.floor(Math.random() * 3)
  ];
  logoParams.join = (['round', 'miter', 'bevel'] as const)[
    Math.floor(Math.random() * 3)
  ];
  logoParams.letterSpacing = Math.random() > 0.5 ? r(-1, 2.5, 0.25) : 0;
}

function resetLogoParams() {
  Object.assign(logoParams, defaultLogoParams);
}

function randomizeLogo() {
  if (logoMode.value === 'seed') {
    logoSeed.value = Math.floor(Math.random() * 1000);
  } else {
    randomizeLogoParams();
  }
}

function resetLogo() {
  if (logoMode.value === 'seed') {
    logoSeed.value = 42;
  } else {
    resetLogoParams();
  }
}

const fontApplied = ref(false);
let activeFontFace: FontFace | null = null;

function currentFontSeed() {
  return logoMode.value === 'seed' ? logoSeed.value : { ...logoParams };
}

async function syncAppliedFont() {
  if (!fontApplied.value) {
    if (activeFontFace) {
      document.fonts.delete(activeFontFace);
      activeFontFace = null;
    }
    return;
  }

  const font = buildSkeletonFont(currentFontSeed(), 'RulableCustom');
  const nextFace = new FontFace('RulableCustom', font.toArrayBuffer());
  await nextFace.load();
  if (!fontApplied.value) return;
  if (activeFontFace) document.fonts.delete(activeFontFace);
  document.fonts.add(nextFace);
  activeFontFace = nextFace;
}

function toggleApplyFont() {
  fontApplied.value = !fontApplied.value;
}

function downloadCustomFont() {
  const font = buildSkeletonFont(currentFontSeed(), 'RulableCustom');
  const blob = new Blob([font.toArrayBuffer()], { type: 'font/otf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'rulable-custom.otf';
  link.click();
  URL.revokeObjectURL(url);
}

watch(
  [fontApplied, logoMode, logoSeed, logoParams],
  () => {
    void syncAppliedFont();
  },
  { deep: true },
);

function onLogoWidthInput(event: Event) {
  const val = Number((event.target as HTMLInputElement).value);
  logoParams.width = val < 6 ? undefined : val;
}

const resolvedTheme = computed(() => {
  const body = codeSnippet.value.replace(
    /^import\s+\{[\s\S]*?\}\s+from\s+'rulable';\s*/m,
    '',
  );
  const exec = new Function(
    'color',
    'colorMix',
    'content',
    'contrastColor',
    'harmony',
    'inherit',
    'leading',
    'list',
    'presetRulable',
    'ratio',
    'scale',
    'surface',
    'svgText',
    'tracking',
    `"use strict";\n${body.replace(/presetRulable\(/, 'return presetRulable(')}`,
  );
  return exec(
    color,
    colorMix,
    content,
    contrastColor,
    harmony,
    inherit,
    leading,
    list,
    createStyle,
    ratio,
    scale,
    surface,
    svgText,
    tracking,
  );
});

const typographyRows = computed(() => {
  const lightType = resolvedTheme.value?.light?.type ?? {};
  const sizes = (lightType.size ?? {}) as Record<string, string>;
  const leadings = (lightType.leading ?? {}) as Record<string, number>;
  const trackings = (lightType.tracking ?? {}) as Record<string, string>;
  return [...typeSizeNames].reverse().map((name) => ({
    name,
    size: sizes[name] ?? '',
    leading: Number((leadings[name] ?? 1.6).toFixed(2)),
    tracking: trackings[name] ?? '0em',
  }));
});

watchEffect(() => {
  if (themeOverride.value) {
    document.documentElement.dataset.theme = themeOverride.value;
  } else {
    delete document.documentElement.dataset.theme;
  }

  ensureLiveStyle().textContent = toCSS(resolvedTheme.value);
});
</script>

<template>
  <header class="site-header">
    <div class="container header-inner">
      <strong class="brand" aria-label="Rulable">
        <span class="brand-logo" aria-hidden="true"></span>
      </strong>
      <nav class="header-nav">
        <a href="https://github.com/haova/rulable">GitHub</a>
      </nav>
    </div>
  </header>

  <main class="container">
    <section id="color" class="section">
      <header class="section-header section-header-row">
        <h2>Color</h2>
        <div class="color-theme-toggle" role="group" aria-label="Color theme">
          <OklchColorWheel
            v-model="basePrimary"
            label="base primary"
            trigger-class="btn btn-secondary color-seed-picker"
          >
            <span
              class="color-seed-dot"
              :style="{ backgroundColor: basePrimary }"
            ></span>
            <code>{{ basePrimary }}</code>
          </OklchColorWheel>
          <button
            v-for="mode in ['light', 'dark'] as const"
            :key="mode"
            type="button"
            :aria-pressed="colorMode === mode"
            :class="[
              'btn',
              colorMode === mode ? 'btn-primary' : 'btn-secondary',
            ]"
            @click="themeOverride = mode"
          >
            {{ mode === 'light' ? 'Light' : 'Dark' }}
          </button>
          <button
            type="button"
            :aria-pressed="tintByTheme[colorMode]"
            :class="[
              'btn',
              tintByTheme[colorMode] ? 'btn-primary' : 'btn-secondary',
            ]"
            @click="tintByTheme[colorMode] = !tintByTheme[colorMode]"
          >
            Tint
          </button>
          <select
            v-model="selectedHarmony"
            class="btn btn-secondary"
            aria-label="Color harmony"
          >
            <option value="none">none</option>
            <option v-for="item in harmonyOptions" :key="item" :value="item">
              {{ item }}
            </option>
          </select>
        </div>
      </header>

      <div class="swatch-grid">
        <OklchColorWheel
          v-model="colors.primary"
          label="primary"
          trigger-class="swatch swatch-input"
        >
          <span class="swatch-chip swatch-chip-bordered swatch-primary"></span>
          <span class="swatch-meta">
            <span class="swatch-title">
              <strong>primary</strong>
              <code>--color-primary</code>
            </span>
            <code>{{ colors.primary }}</code>
            <code>{{ resolveColor(colors.primary, 'oklch') }}</code>
          </span>
        </OklchColorWheel>

        <OklchColorWheel
          v-for="item in pickers"
          :key="item.key"
          v-model="colors[item.key]"
          :label="item.key"
          trigger-class="swatch swatch-input"
        >
          <span
            :class="[
              'swatch-chip',
              'swatch-chip-bordered',
              `swatch-${item.key}`,
            ]"
          ></span>
          <span class="swatch-meta">
            <span class="swatch-title">
              <strong>{{ item.key }}</strong>
              <code>{{ item.cssVar }}</code>
            </span>
            <code>{{ colors[item.key] }}</code>
            <code>{{ resolveColor(colors[item.key], 'oklch') }}</code>
          </span>
        </OklchColorWheel>
      </div>

      <div v-if="harmonyColors.length" class="swatch-grid swatch-harmony-row">
        <div
          v-for="item in harmonyColors"
          :key="item.key"
          class="swatch swatch-input"
        >
          <div
            class="swatch-chip swatch-chip-bordered"
            :style="{ backgroundColor: item.value }"
          ></div>
          <div class="swatch-meta">
            <div class="swatch-title">
              <strong>{{ item.key }}</strong>
              <code>--color-{{ item.key }}</code>
            </div>
            <code>{{ item.value }}</code>
            <code>{{ resolveColor(item.value, 'oklch') }}</code>
          </div>
        </div>
      </div>

      <div class="swatch-grid swatch-contrast-row">
        <div
          v-for="pair in contrastPairs"
          :key="`${pair.fg}-${pair.bg}`"
          :class="[
            'swatch',
            'swatch-preview',
            `swatch-${pair.bg}`,
            `swatch-fg-${pair.fg}`,
          ]"
        >
          <span class="swatch-glyph">{{
            previewContrast(pair.fg, pair.bg).rank
          }}</span>
          <code>ΔL = {{ previewContrast(pair.fg, pair.bg).deltaL }}</code>
          <code>{{ pair.fg }} / {{ pair.bg }}</code>
        </div>
      </div>
    </section>

    <section id="svg" class="section">
      <header
        class="section-header"
        style="
          display: flex;
          justify-content: space-between;
          align-items: baseline;
        "
      >
        <h2>SVG Text</h2>
        <code>--asset-logo</code>
      </header>
      <div class="svg-playground">
        <div class="svg-preview" role="img" :aria-label="logoText"></div>
        <div class="svg-controls">
          <label>
            Text
            <input v-model="logoText" type="text" maxlength="12" />
          </label>
          <label>
            Mode
            <select v-model="logoMode">
              <option value="params">Params</option>
              <option value="seed">Seed</option>
            </select>
          </label>
          <template v-if="logoMode === 'seed'">
            <label>
              Seed ({{ logoSeed }})
              <input v-model.number="logoSeed" type="number" />
            </label>
          </template>
          <template v-else>
            <label
              >Waist ({{ logoParams.waist }})
              <input
                v-model.number="logoParams.waist"
                type="range"
                min="-1"
                max="1"
                step="0.1"
            /></label>
            <label
              >Flat Top ({{ logoParams.flatTop }})
              <input
                v-model.number="logoParams.flatTop"
                type="range"
                min="0"
                max="1"
                step="0.1"
            /></label>
            <label
              >Bulge ({{ logoParams.bulge }})
              <input
                v-model.number="logoParams.bulge"
                type="range"
                min="0.7"
                max="1.3"
                step="0.05"
            /></label>
            <label
              >Gap ({{ logoParams.gap }})
              <input
                v-model.number="logoParams.gap"
                type="range"
                min="0"
                max="0.3"
                step="0.02"
            /></label>
            <label
              >Skew ({{ logoParams.skew }})
              <input
                v-model.number="logoParams.skew"
                type="range"
                min="-1.5"
                max="1.5"
                step="0.1"
            /></label>
            <label
              >Roundness ({{ logoParams.roundness }})
              <input
                v-model.number="logoParams.roundness"
                type="range"
                min="0"
                max="0.3"
                step="0.02"
            /></label>
            <label
              >Stroke ({{ logoParams.strokeWidth }})
              <input
                v-model.number="logoParams.strokeWidth"
                type="range"
                min="0.4"
                max="2"
                step="0.1"
            /></label>
            <label
              >Width ({{ logoParams.width ?? 'undefined' }})
              <input
                :value="logoParams.width ?? 5.5"
                type="range"
                min="5.5"
                max="11"
                step="0.5"
                @input="onLogoWidthInput"
            /></label>
            <label
              >Jitter ({{ logoParams.jitter }})
              <input
                v-model.number="logoParams.jitter"
                type="range"
                min="0"
                max="1.5"
                step="0.05"
            /></label>
            <label
              >Spacing ({{ logoParams.letterSpacing }})
              <input
                v-model.number="logoParams.letterSpacing"
                type="range"
                min="-2"
                max="4"
                step="0.25"
            /></label>
            <label>
              Cap
              <select v-model="logoParams.cap">
                <option value="round">round</option>
                <option value="butt">butt</option>
                <option value="square">square</option>
              </select>
            </label>
            <label>
              Join
              <select v-model="logoParams.join">
                <option value="round">round</option>
                <option value="miter">miter</option>
                <option value="bevel">bevel</option>
              </select>
            </label>
          </template>
        </div>
        <div class="svg-actions" role="group" aria-label="SVG actions">
          <button
            type="button"
            class="btn btn-secondary"
            @click="randomizeLogo"
          >
            Randomize
          </button>
          <button type="button" class="btn btn-secondary" @click="resetLogo">
            Reset
          </button>
          <button
            type="button"
            :aria-pressed="fontApplied"
            :class="['btn', fontApplied ? 'btn-primary' : 'btn-secondary']"
            @click="toggleApplyFont"
          >
            {{ fontApplied ? 'Applied Font' : 'Apply Font' }}
          </button>
          <button
            type="button"
            class="btn btn-secondary"
            @click="downloadCustomFont"
          >
            Download Font
          </button>
        </div>
      </div>
    </section>

    <section id="scale" class="section">
      <header
        class="section-header"
        style="
          display: flex;
          justify-content: space-between;
          align-items: baseline;
        "
      >
        <h2>Linear Scale</h2>
        <p>
          <code
            >scale('1rem', 0.25, ['body', 'item', 'section', 'title',
            'display'])</code
          >
        </p>
      </header>
      <div class="card type-list">
        <div v-for="row in typeSamples" :key="row.varName" class="type-row">
          <code>{{ row.varName }}</code>
          <span :class="['type-sample', row.className]">{{ row.label }}</span>
        </div>
      </div>
    </section>

    <section id="ratio" class="section">
      <header
        class="section-header"
        style="
          display: flex;
          justify-content: space-between;
          align-items: baseline;
        "
      >
        <h2>Geometric Ratio</h2>
        <p>
          <code
            >ratio('0.25rem', 2, ['tiny', 'small', 'medium', 'large',
            'huge'])</code
          >
        </p>
      </header>
      <div class="card spacing-list">
        <div v-for="size in spacingSizes" :key="size" class="spacing-row">
          <code>--spacing-{{ size }}</code>
          <div :class="['spacing-bar', `bar-${size}`]"></div>
        </div>
      </div>
    </section>

    <section id="typography" class="section">
      <header class="section-header section-header-row">
        <h2>Typography</h2>
        <div class="color-theme-toggle" role="group" aria-label="Typography">
          <button
            v-for="(item, key) in TYPE_SAMPLES"
            :key="key"
            type="button"
            :aria-pressed="typeLocale === key"
            :class="[
              'btn',
              typeLocale === key ? 'btn-primary' : 'btn-secondary',
            ]"
            @click="selectTypeLocale(key)"
          >
            {{ item.label }}
          </button>
          <button
            type="button"
            :aria-pressed="typeUppercase"
            :class="['btn', typeUppercase ? 'btn-primary' : 'btn-secondary']"
            @click="typeUppercase = !typeUppercase"
          >
            UPPERCASE
          </button>
          <button
            type="button"
            class="btn btn-secondary"
            @click="resetTypography"
          >
            Reset
          </button>
        </div>
      </header>

      <div class="typo-playground">
        <div class="svg-controls">
          <label>
            <span
              >Base Leading (<code>L_0</code>:
              {{ typeLeadingBase.toFixed(2) }})</span
            >
            <input
              v-model.number="typeLeadingBase"
              type="range"
              min="1.3"
              max="1.9"
              step="0.05"
            />
          </label>
          <label>
            <span
              >Min Leading (<code>L_min</code>:
              {{ typeLeadingMin.toFixed(2) }})</span
            >
            <input
              v-model.number="typeLeadingMin"
              type="range"
              min="0.95"
              max="1.3"
              step="0.05"
            />
          </label>
          <label>
            <span
              >Base Tracking (<code>t_0</code>:
              {{ typeTrackingBase.toFixed(3) }}em)</span
            >
            <input
              v-model.number="typeTrackingBase"
              type="range"
              min="-0.02"
              max="0.08"
              step="0.005"
            />
          </label>
          <label>
            <span
              >Tracking Slope (<code>k</code>:
              {{ typeTrackingSlope.toFixed(3) }}em)</span
            >
            <input
              v-model.number="typeTrackingSlope"
              type="range"
              min="0"
              max="0.04"
              step="0.002"
            />
          </label>
        </div>

        <div class="typo-list">
          <div v-for="row in typographyRows" :key="row.name" class="typo-row">
            <div class="typo-meta">
              <strong>{{ row.name }}</strong>
              <code>
                {{ row.size }} / {{ row.leading }} / {{ row.tracking }}
              </code>
            </div>
            <p
              :class="[
                'typo-sample',
                `type-${row.name}`,
                { 'typo-upper': typeUppercase },
              ]"
              :style="{
                lineHeight: `var(--type-leading-${row.name})`,
                letterSpacing: `var(--type-tracking-${row.name})`,
              }"
            >
              {{ TYPE_SAMPLES[typeLocale].lines[0] }}<br />{{
                TYPE_SAMPLES[typeLocale].lines[1]
              }}
            </p>
          </div>
        </div>
      </div>
    </section>

    <section id="media" class="section">
      <header
        class="section-header"
        style="
          display: flex;
          justify-content: space-between;
          align-items: baseline;
        "
      >
        <h2>Media Var Transformer</h2>
        <p>
          Standard CSS <code>@media (min-width: var(--breakpoint-*))</code>
          rewritten at build time to resolved breakpoint values.
        </p>
      </header>
      <div class="bp-grid">
        <div
          v-for="bp in breakpoints"
          :key="bp.name"
          :class="['card', 'bp-card', `bp-${bp.name}`]"
        >
          <strong>{{ bp.name }}</strong>
          <code>{{ bp.value }}</code>
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container">
      <p>
        Rulable 1.0 &mdash;
        <a href="https://github.com/haova/rulable">github.com/haova/rulable</a>
      </p>
    </div>
  </footer>

  <div
    v-if="drawerOpen"
    class="drawer-backdrop"
    @click="drawerOpen = false"
  ></div>
  <aside
    :class="['code-drawer', { 'code-drawer-open': drawerOpen }]"
    aria-label="Preset code"
  >
    <button
      type="button"
      class="code-drawer-tab"
      @click="drawerOpen = !drawerOpen"
    >
      Code
    </button>
    <pre class="code-drawer-body"><code>{{ codeSnippet }}</code></pre>
  </aside>
</template>
