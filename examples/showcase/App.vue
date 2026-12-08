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
import {
  colorMix,
  harmony,
  inherit,
  ratio,
  scale,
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

const resolvedTheme = computed(() => {
  const lightTintEnabled = tintByTheme.light;
  const lightBaseSurface = resolveSurface(
    'light',
    undefined,
    lightTintEnabled ? basePrimary.value : undefined,
  );
  const lightPrimary =
    colorMode.value === 'light'
      ? colors.primary
      : resolveContrastColor(basePrimary.value, lightBaseSurface, 0.5);
  const lightTint = lightTintEnabled ? lightPrimary : undefined;
  const lightSurface =
    colorMode.value === 'light'
      ? colors.surface
      : resolveSurface('light', undefined, lightTint);
  const lightContent =
    colorMode.value === 'light'
      ? colors.content
      : resolveContent('light', undefined, lightTint);
  const lightPalette =
    colorMode.value === 'light'
      ? buildPalette(
          lightPrimary,
          lightSurface,
          lightContent,
          colors.panel,
          colors.muted,
          colors.border,
        )
      : buildPalette(lightPrimary, lightSurface, lightContent);

  const darkTintEnabled = tintByTheme.dark;
  const darkBaseSurface = resolveSurface(
    'dark',
    undefined,
    darkTintEnabled ? basePrimary.value : undefined,
  );
  const darkPrimary =
    colorMode.value === 'dark'
      ? colors.primary
      : resolveContrastColor(basePrimary.value, darkBaseSurface, 0.5);
  const darkTint = darkTintEnabled ? darkPrimary : undefined;
  const darkSurface =
    colorMode.value === 'dark'
      ? colors.surface
      : resolveSurface('dark', undefined, darkTint);
  const darkContent =
    colorMode.value === 'dark'
      ? colors.content
      : resolveContent('dark', undefined, darkTint);
  const darkPalette =
    colorMode.value === 'dark'
      ? buildPalette(
          darkPrimary,
          darkSurface,
          darkContent,
          colors.panel,
          colors.muted,
          colors.border,
        )
      : buildPalette(darkPrimary, darkSurface, darkContent);

  return createStyle({
    light: {
      color: lightPalette,
      spacing: ratio(spacingBase, spacingRatio, spacingSizes),
      type: {
        caption: typeCaption,
        size: scale(typeSizeBase, typeSizeStep, typeSizeNames),
        ...typeFamilies,
      },
      radius: ratio(radiusBase, radiusRatio, radiusSizes),
    },
    dark: inherit('$light', {
      color: darkPalette,
    }),
  });
});

watchEffect(() => {
  if (themeOverride.value) {
    document.documentElement.dataset.theme = themeOverride.value;
  } else {
    delete document.documentElement.dataset.theme;
  }

  ensureLiveStyle().textContent = toCSS(resolvedTheme.value);
});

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
    'presetRulable',
    'ratio',
    'scale',
    'surface',
  ].sort();

  return `import {
${imports.map((name) => `  ${name},`).join('\n')}
} from 'rulable';

const selectedColor = '${basePrimary.value}';

presetRulable({
  light: {
${formatColorBlock('light')}
    spacing: ratio('${spacingBase}', ${spacingRatio}, ${list(spacingSizes)}),
    type: {
      caption: '${typeCaption}',
      size: scale('${typeSizeBase}', ${typeSizeStep}, ${list(typeSizeNames)}),
      family: ${list(typeFamilies.family)},
      heading: ${list(typeFamilies.heading)},
      mono: ${list(typeFamilies.mono)},
    },
    radius: ratio('${radiusBase}', ${radiusRatio}, ${list(radiusSizes)}),
  },
  dark: inherit('$light', {
${formatColorBlock('dark')}
  }),
})`;
});

onMounted(() => mediaQuery.addEventListener('change', onSystemChange));
onUnmounted(() => mediaQuery.removeEventListener('change', onSystemChange));
</script>

<template>
  <header class="site-header">
    <div class="container header-inner">
      <strong class="brand">Rulable</strong>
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
          <label
            class="btn btn-secondary color-seed-picker"
            for="seed-color-input"
          >
            <span
              class="color-seed-dot"
              :style="{ backgroundColor: basePrimary }"
            ></span>
            <input
              id="seed-color-input"
              v-model="basePrimary"
              class="sr-only"
              type="color"
              aria-label="base primary color"
            />
            <code>{{ basePrimary }}</code>
          </label>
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
        <label class="swatch swatch-input" for="primary-input">
          <div class="swatch-chip swatch-chip-bordered swatch-primary"></div>
          <input
            id="primary-input"
            v-model="colors.primary"
            class="sr-only"
            type="color"
            aria-label="primary color"
          />
          <div class="swatch-meta">
            <div class="swatch-title">
              <strong>primary</strong>
              <code>--color-primary</code>
            </div>
            <code>{{ colors.primary }}</code>
            <code>{{ resolveColor(colors.primary, 'oklch') }}</code>
          </div>
        </label>

        <label
          v-for="item in pickers"
          :key="item.key"
          class="swatch swatch-input"
          :for="`${item.key}-input`"
        >
          <div
            :class="[
              'swatch-chip',
              'swatch-chip-bordered',
              `swatch-${item.key}`,
            ]"
          ></div>
          <input
            :id="`${item.key}-input`"
            v-model="colors[item.key]"
            class="sr-only"
            type="color"
            :aria-label="`${item.key} color`"
          />
          <div class="swatch-meta">
            <div class="swatch-title">
              <strong>{{ item.key }}</strong>
              <code>{{ item.cssVar }}</code>
            </div>
            <code>{{ colors[item.key] }}</code>
            <code>{{ resolveColor(colors[item.key], 'oklch') }}</code>
          </div>
        </label>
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

    <section id="scale" class="section">
      <header class="section-header">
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
      <header class="section-header">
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

    <section id="media" class="section">
      <header class="section-header">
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
