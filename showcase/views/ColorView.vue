<script setup lang="ts">
import { computed } from 'vue';
import { WCAG_CONTRAST } from '../../src/index';
import { Color, contrastRatio, type ColorValue } from '../../src/rules/color';
import OklchColorWheel from '../components/OklchColorWheel.vue';
import { useTheme } from '../composables/useTheme';

const { selectedColor, resolved, theme } = useTheme();

const activeColors = computed(() => {
  const mode = resolved.value[theme.value] as
    Record<string, unknown> | undefined;
  return mode?.color as Record<string, ColorValue> | undefined;
});

const colorEntries = computed(() => {
  if (!activeColors.value) return [];
  return Object.entries(activeColors.value).map(([name, value]) => ({
    name,
    cssVar: `--color-${name}`,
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

const lightness = (value: ColorValue) => Color.from(value)?.l ?? 0;

const contrastChecks = computed(() => {
  const colors = activeColors.value;
  if (!colors) return [];
  return contrastPairs
    .filter((pair) => colors[pair.fg] && colors[pair.bg])
    .map((pair) => {
      const deltaL = Number(
        contrastRatio(
          lightness(colors[pair.fg]),
          lightness(colors[pair.bg]),
        ).toFixed(2),
      );
      const rank =
        deltaL >= WCAG_CONTRAST.AAA
          ? 'AAA'
          : deltaL >= WCAG_CONTRAST.AA
            ? 'AA'
            : deltaL >= WCAG_CONTRAST.AA_LARGE
              ? 'AA Large'
              : 'Fail';
      return {
        ...pair,
        deltaL: deltaL.toFixed(2),
        rank,
      };
    });
});
</script>

<template>
  <div class="stack">
    <OklchColorWheel v-model="selectedColor" />

    <div class="color-swatches">
      <div v-for="item in colorEntries" :key="item.name" class="color-swatch">
        <span
          class="color-swatch-box"
          :style="{ backgroundColor: `var(${item.cssVar})` }"
        />
        <div>
          <div>{{ item.name }}</div>
          <code>{{ item.cssVar }}: {{ item.value }}</code>
        </div>
      </div>
    </div>

    <div class="contrast-grid">
      <div
        v-for="item in contrastChecks"
        :key="`${item.fg}-${item.bg}`"
        class="contrast-card"
        :style="{
          color: `var(--color-${item.fg})`,
          backgroundColor: `var(--color-${item.bg})`,
        }"
      >
        <span class="swatch-glyph">{{ item.rank }}</span>
        <code>ΔL = {{ item.deltaL }}</code>
        <code>{{ item.fg }} / {{ item.bg }}</code>
      </div>
    </div>
  </div>
</template>
