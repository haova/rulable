<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';

const props = defineProps<{
  modelValue: string;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const SIZE = 180;
const RADIUS = SIZE / 2;
const MAX_CHROMA = 0.37;

const rootRef = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const isOpen = ref(false);
const lightness = ref(0.75);
const chroma = ref(0.14);
const hue = ref(180);
const isDragging = ref(false);

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function linearToSrgb(c: number): number {
  const clamped = Math.max(0, Math.min(1, c));
  return clamped <= 0.0031308
    ? 12.92 * clamped
    : 1.055 * clamped ** (1 / 2.4) - 0.055;
}

function oklchToSrgb(
  l: number,
  c: number,
  hDeg: number,
): [number, number, number] {
  const hRad = (hDeg * Math.PI) / 180;
  const a = c * Math.cos(hRad);
  const b = c * Math.sin(hRad);

  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.291485548 * b;

  const l3 = l_ * l_ * l_;
  const m3 = m_ * m_ * m_;
  const s3 = s_ * s_ * s_;

  const rLin = +4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
  const gLin = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
  const bLin = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3;

  return [
    Math.round(linearToSrgb(rLin) * 255),
    Math.round(linearToSrgb(gLin) * 255),
    Math.round(linearToSrgb(bLin) * 255),
  ];
}

function oklchToHex(l: number, c: number, hDeg: number): string {
  const [r, g, b] = oklchToSrgb(l, c, hDeg);
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function hexToOklch(hex: string): [number, number, number] | null {
  if (typeof hex !== 'string') return null;
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex.trim());
  if (!match) return null;

  const r = srgbToLinear(parseInt(match[1], 16) / 255);
  const g = srgbToLinear(parseInt(match[2], 16) / 255);
  const b = srgbToLinear(parseInt(match[3], 16) / 255);

  const l_ = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m_ = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s_ = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const bOk = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

  const C = Math.hypot(a, bOk);
  let H = (Math.atan2(bOk, a) * 180) / Math.PI;
  if (H < 0) H += 360;

  return [L, C, H];
}

function drawWheel() {
  const canvas = canvasRef.value;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const img = ctx.createImageData(SIZE, SIZE);
  const data = img.data;

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const dx = x - RADIUS;
      const dy = y - RADIUS;
      const dist = Math.hypot(dx, dy);
      const idx = (y * SIZE + x) * 4;

      if (dist <= RADIUS) {
        const c = (dist / RADIUS) * MAX_CHROMA;
        let h = (Math.atan2(dy, dx) * 180) / Math.PI;
        if (h < 0) h += 360;
        const [r, g, b] = oklchToSrgb(lightness.value, c, h);
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;
      } else {
        data[idx + 3] = 0;
      }
    }
  }

  ctx.putImageData(img, 0, 0);

  const hRad = (hue.value * Math.PI) / 180;
  const rPos = Math.min(1, chroma.value / MAX_CHROMA) * RADIUS;
  const px = RADIUS + rPos * Math.cos(hRad);
  const py = RADIUS + rPos * Math.sin(hRad);

  ctx.beginPath();
  ctx.arc(px, py, 4, 0, Math.PI * 2);
  ctx.strokeStyle = lightness.value > 0.6 ? '#000000' : '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function updateFromPointer(e: PointerEvent) {
  const canvas = canvasRef.value;
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const dx = e.clientX - rect.left - RADIUS;
  const dy = e.clientY - rect.top - RADIUS;
  const dist = Math.min(RADIUS, Math.hypot(dx, dy));

  chroma.value = (dist / RADIUS) * MAX_CHROMA;
  let h = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (h < 0) h += 360;
  hue.value = h;

  emit(
    'update:modelValue',
    oklchToHex(lightness.value, chroma.value, hue.value),
  );
  drawWheel();
}

function onPointerDown(e: PointerEvent) {
  isDragging.value = true;
  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  updateFromPointer(e);
}

function onPointerMove(e: PointerEvent) {
  if (!isDragging.value) return;
  updateFromPointer(e);
}

function onPointerUp() {
  isDragging.value = false;
}

function onLightnessInput(e: Event) {
  lightness.value = Number((e.target as HTMLInputElement).value);
  emit(
    'update:modelValue',
    oklchToHex(lightness.value, chroma.value, hue.value),
  );
  drawWheel();
}

watch(
  () => props.modelValue,
  (val) => {
    const parsed = hexToOklch(val);
    if (parsed) {
      [lightness.value, chroma.value, hue.value] = parsed;
      drawWheel();
    }
  },
  { immediate: true },
);

function onDocumentClick(e: MouseEvent) {
  if (
    isOpen.value &&
    rootRef.value &&
    !rootRef.value.contains(e.target as Node)
  ) {
    isOpen.value = false;
  }
}

watch(isOpen, (open) => {
  if (open) {
    requestAnimationFrame(drawWheel);
  }
});

onMounted(() => {
  drawWheel();
  document.addEventListener('click', onDocumentClick);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick);
});
</script>

<template>
  <div ref="rootRef" class="oklch-wheel">
    <button
      type="button"
      class="oklch-trigger"
      :style="{ backgroundColor: modelValue }"
      :aria-expanded="isOpen"
      aria-label="Primary color"
      @click="isOpen = !isOpen"
    />
    <div v-if="isOpen" class="oklch-dropdown">
      <canvas
        ref="canvasRef"
        :width="SIZE"
        :height="SIZE"
        aria-label="OKLCH color wheel"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      />
      <input
        type="range"
        min="0.15"
        max="0.95"
        step="0.01"
        :value="lightness"
        aria-label="Lightness"
        @input="onLightnessInput"
      />
    </div>
  </div>
</template>
