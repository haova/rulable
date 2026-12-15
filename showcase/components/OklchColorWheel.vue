<script lang="ts">
import { ref } from 'vue';

const activePickerId = ref<symbol | null>(null);
</script>

<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, watch } from 'vue';
import type { ColorValue } from '../../src/rules/color';
import {
  MAX_CHROMA,
  maxChroma,
  normalizeHue,
  oklchToHex,
  oklchToWheelOffset,
  parseColorToHex,
  parseOklch,
  renderOklchWheel,
  wheelOffsetToOklch,
} from '../utils/oklch';

const WHEEL_SIZE = 208;
const WHEEL_RADIUS = WHEEL_SIZE / 2 - 1;
const LIGHTNESS_STOPS = 12;

const props = withDefaults(
  defineProps<{
    modelValue: ColorValue;
    label?: string;
    triggerClass?: unknown;
  }>(),
  {
    label: 'Color',
    triggerClass: undefined,
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const pickerId = Symbol('oklch-color-wheel');
const isOpen = computed(() => activePickerId.value === pickerId);

const triggerRef = ref<HTMLButtonElement | null>(null);
const popupRef = ref<HTMLDivElement | null>(null);
const wheelRef = ref<HTMLDivElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const lightnessTrackRef = ref<HTMLDivElement | null>(null);

const l = ref(0.5);
const c = ref(0);
const h = ref(0);
const wheelRatio = ref(0);
const hexDraft = ref('#000000');
const popupPos = ref({ top: 0, left: 0 });

let lastEmittedHex: string | null = null;
let lastRenderedL = Number.NaN;
let rafDrawId: number | null = null;

const currentHex = computed(() => oklchToHex(l.value, c.value, h.value));
const currentMaxChroma = computed(() => maxChroma(l.value, h.value));

const thumbOffset = computed(() => {
  const mc = currentMaxChroma.value;
  if (mc <= 1e-6) {
    const rad = (normalizeHue(h.value) * Math.PI) / 180;
    return {
      x: wheelRatio.value * WHEEL_RADIUS * Math.sin(rad),
      y: -wheelRatio.value * WHEEL_RADIUS * Math.cos(rad),
    };
  }
  const pos = oklchToWheelOffset(c.value, h.value, l.value, WHEEL_RADIUS);
  return { x: pos.x, y: pos.y };
});

const lightnessGradient = computed(() => {
  const stops: string[] = [];
  const sampleC =
    c.value > 1e-4
      ? c.value
      : wheelRatio.value > 1e-4
        ? wheelRatio.value * maxChroma(0.65, h.value)
        : 0;

  for (let i = 0; i <= LIGHTNESS_STOPS; i++) {
    const t = i / LIGHTNESS_STOPS;
    stops.push(`${oklchToHex(t, sampleC, h.value)} ${(t * 100).toFixed(1)}%`);
  }
  return `linear-gradient(to right, ${stops.join(', ')})`;
});

const formattedL = computed(() => Number(l.value.toFixed(3)));
const formattedC = computed(() => Number(c.value.toFixed(3)));
const formattedH = computed(() => Math.round(normalizeHue(h.value)));

function syncFromValue(value: ColorValue) {
  const incomingHex = parseColorToHex(value);
  if (incomingHex && incomingHex === lastEmittedHex) {
    return;
  }

  const coords = parseOklch(value, h.value);
  l.value = coords.l;
  c.value = coords.c;
  h.value = coords.h;

  const mc = maxChroma(coords.l, coords.h);
  wheelRatio.value = mc > 1e-6 ? Math.min(1, coords.c / mc) : 0;

  const hex = incomingHex ?? oklchToHex(coords.l, coords.c, coords.h);
  hexDraft.value = hex;
  lastEmittedHex = hex;
}

watch(
  () => props.modelValue,
  (val) => {
    syncFromValue(val);
  },
  { immediate: true },
);

function emitCurrent(syncHexDraft = true) {
  const hex = oklchToHex(l.value, c.value, h.value);
  lastEmittedHex = hex;
  if (syncHexDraft) {
    hexDraft.value = hex;
  }
  emit('update:modelValue', hex);
}

function drawWheel(force = false) {
  const canvas = canvasRef.value;
  if (!canvas || !isOpen.value) return;

  const targetL = Number(l.value.toFixed(4));
  if (!force && lastRenderedL === targetL) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pxSize = Math.round(WHEEL_SIZE * dpr);
  if (canvas.width !== pxSize || canvas.height !== pxSize) {
    canvas.width = pxSize;
    canvas.height = pxSize;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  renderOklchWheel(ctx, pxSize, dpr, l.value);
  lastRenderedL = targetL;
}

function scheduleDraw(force = false) {
  if (rafDrawId !== null) {
    cancelAnimationFrame(rafDrawId);
  }
  rafDrawId = requestAnimationFrame(() => {
    rafDrawId = null;
    drawWheel(force);
  });
}

function updatePopupPosition() {
  const trigger = triggerRef.value;
  const popup = popupRef.value;
  if (!trigger || !popup) return;

  const margin = 12;
  const gap = 8;
  const triggerRect = trigger.getBoundingClientRect();
  const popupRect = popup.getBoundingClientRect();

  const maxLeft = Math.max(
    margin,
    window.innerWidth - popupRect.width - margin,
  );
  const left = Math.min(Math.max(margin, triggerRect.left), maxLeft);

  const fitsBelow =
    triggerRect.bottom + gap + popupRect.height <= window.innerHeight - margin;
  const fitsAbove = triggerRect.top - gap - popupRect.height >= margin;

  let top: number;
  if (fitsBelow) {
    top = triggerRect.bottom + gap;
  } else if (fitsAbove) {
    top = triggerRect.top - gap - popupRect.height;
  } else {
    const maxTop = Math.max(
      margin,
      window.innerHeight - popupRect.height - margin,
    );
    top = Math.min(Math.max(margin, triggerRect.bottom + gap), maxTop);
  }

  popupPos.value = { top, left };
}

function closePopup(restoreFocus = false) {
  if (isOpen.value) {
    activePickerId.value = null;
    if (restoreFocus) {
      triggerRef.value?.focus();
    }
  }
}

function togglePopup() {
  if (isOpen.value) {
    activePickerId.value = null;
  } else {
    activePickerId.value = pickerId;
  }
}

function onDocumentPointerDown(event: PointerEvent) {
  const target = event.target as Node | null;
  if (!target) return;
  if (popupRef.value?.contains(target) || triggerRef.value?.contains(target)) {
    return;
  }
  closePopup();
}

function onDocumentKeyDown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault();
    closePopup(true);
  }
}

function attachGlobalListeners() {
  document.addEventListener('pointerdown', onDocumentPointerDown);
  document.addEventListener('keydown', onDocumentKeyDown);
  window.addEventListener('resize', updatePopupPosition, { passive: true });
  window.addEventListener('scroll', updatePopupPosition, {
    capture: true,
    passive: true,
  });
}

function detachGlobalListeners() {
  document.removeEventListener('pointerdown', onDocumentPointerDown);
  document.removeEventListener('keydown', onDocumentKeyDown);
  window.removeEventListener('resize', updatePopupPosition);
  window.removeEventListener('scroll', updatePopupPosition, true);
}

watch(isOpen, async (open) => {
  if (open) {
    hexDraft.value = currentHex.value;
    attachGlobalListeners();
    await nextTick();
    updatePopupPosition();
    drawWheel(true);
  } else {
    detachGlobalListeners();
    hexDraft.value = currentHex.value;
    lastRenderedL = Number.NaN;
  }
});

watch(l, () => {
  if (isOpen.value) {
    scheduleDraw();
  }
});

onUnmounted(() => {
  detachGlobalListeners();
  if (rafDrawId !== null) {
    cancelAnimationFrame(rafDrawId);
  }
  if (isOpen.value) {
    activePickerId.value = null;
  }
});

function updateFromWheelPointer(event: PointerEvent) {
  const wheel = wheelRef.value;
  if (!wheel) return;
  const rect = wheel.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const radius = Math.max(1, rect.width / 2 - 1);

  const next = wheelOffsetToOklch(
    event.clientX - cx,
    event.clientY - cy,
    radius,
    l.value,
    h.value,
  );
  c.value = next.c;
  h.value = next.h;
  wheelRatio.value = next.ratio;
  emitCurrent();
}

function onWheelPointerDown(event: PointerEvent) {
  if (event.button !== 0) return;
  const wheel = wheelRef.value;
  if (!wheel) return;
  wheel.focus();
  wheel.setPointerCapture(event.pointerId);
  updateFromWheelPointer(event);
}

function onWheelPointerMove(event: PointerEvent) {
  const wheel = wheelRef.value;
  if (!wheel || !wheel.hasPointerCapture(event.pointerId)) return;
  updateFromWheelPointer(event);
}

function onWheelPointerUp(event: PointerEvent) {
  const wheel = wheelRef.value;
  if (wheel && wheel.hasPointerCapture(event.pointerId)) {
    wheel.releasePointerCapture(event.pointerId);
  }
}

function onWheelKeyDown(event: KeyboardEvent) {
  const stepH = event.shiftKey ? 15 : 3;
  const stepRatio = event.shiftKey ? 0.1 : 0.03;

  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    h.value = normalizeHue(h.value - stepH);
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    h.value = normalizeHue(h.value + stepH);
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    wheelRatio.value = Math.min(1, wheelRatio.value + stepRatio);
  } else if (event.key === 'ArrowDown') {
    event.preventDefault();
    wheelRatio.value = Math.max(0, wheelRatio.value - stepRatio);
  } else {
    return;
  }

  c.value = wheelRatio.value * maxChroma(l.value, h.value);
  emitCurrent();
}

let dragStartC = 0;
let dragStartH = 0;
let dragStartRatio = 0;

function applyLightness(
  nextL: number,
  targetC: number,
  targetH: number,
  targetRatio: number,
) {
  const clampedL = Math.min(1, Math.max(0, nextL));
  l.value = clampedL;
  const mc = maxChroma(clampedL, targetH);

  if (clampedL <= 0 || clampedL >= 1) {
    c.value = 0;
    wheelRatio.value = targetRatio;
  } else if (targetC <= 1e-4 && targetRatio > 1e-4) {
    wheelRatio.value = targetRatio;
    c.value = targetRatio * mc;
  } else {
    c.value = Math.min(targetC, mc);
    wheelRatio.value = mc > 1e-6 ? Math.min(1, c.value / mc) : targetRatio;
  }

  h.value = targetH;
  emitCurrent();
}

function updateFromLightnessPointer(event: PointerEvent) {
  const track = lightnessTrackRef.value;
  if (!track) return;
  const rect = track.getBoundingClientRect();
  const nextL = rect.width > 0 ? (event.clientX - rect.left) / rect.width : 0;
  applyLightness(nextL, dragStartC, dragStartH, dragStartRatio);
}

function onLightnessPointerDown(event: PointerEvent) {
  if (event.button !== 0) return;
  const track = lightnessTrackRef.value;
  if (!track) return;
  dragStartC = c.value;
  dragStartH = h.value;
  dragStartRatio = wheelRatio.value;
  track.focus();
  track.setPointerCapture(event.pointerId);
  updateFromLightnessPointer(event);
}

function onLightnessPointerMove(event: PointerEvent) {
  const track = lightnessTrackRef.value;
  if (!track || !track.hasPointerCapture(event.pointerId)) return;
  updateFromLightnessPointer(event);
}

function onLightnessPointerUp(event: PointerEvent) {
  const track = lightnessTrackRef.value;
  if (track && track.hasPointerCapture(event.pointerId)) {
    track.releasePointerCapture(event.pointerId);
  }
}

function onLightnessKeyDown(event: KeyboardEvent) {
  const step = event.shiftKey ? 0.05 : 0.01;
  let nextL = l.value;

  if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
    nextL -= step;
  } else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
    nextL += step;
  } else if (event.key === 'Home') {
    nextL = 0;
  } else if (event.key === 'End') {
    nextL = 1;
  } else {
    return;
  }

  event.preventDefault();
  applyLightness(nextL, c.value, h.value, wheelRatio.value);
}

function onLightnessInput(event: Event) {
  const input = event.target as HTMLInputElement;
  if (input.value.trim() === '') return;
  const raw = Number(input.value);
  if (!Number.isFinite(raw)) return;
  applyLightness(raw, c.value, h.value, wheelRatio.value);
}

function onChromaInput(event: Event) {
  const input = event.target as HTMLInputElement;
  if (input.value.trim() === '') return;
  const raw = Number(input.value);
  if (!Number.isFinite(raw)) return;
  const mc = maxChroma(l.value, h.value);
  const clampedC = Math.min(Math.max(0, raw), mc);
  c.value = clampedC;
  wheelRatio.value = mc > 1e-6 ? Math.min(1, clampedC / mc) : 0;
  emitCurrent();
}

function onHueInput(event: Event) {
  const input = event.target as HTMLInputElement;
  if (input.value.trim() === '') return;
  const raw = Number(input.value);
  if (!Number.isFinite(raw)) return;
  const nextH = normalizeHue(raw);
  h.value = nextH;
  const mc = maxChroma(l.value, nextH);
  c.value = Math.min(c.value, mc);
  wheelRatio.value = mc > 1e-6 ? Math.min(1, c.value / mc) : wheelRatio.value;
  emitCurrent();
}

function resetFieldDisplay(event: Event, value: number) {
  (event.target as HTMLInputElement).value = String(value);
}

function normalizeHexCandidate(raw: string): string {
  const trimmed = raw.trim();
  if (/^[0-9a-f]{3}$/i.test(trimmed) || /^[0-9a-f]{6}$/i.test(trimmed)) {
    return `#${trimmed}`;
  }
  return trimmed;
}

function applyParsedHex(parsedHex: string, syncHexDraft: boolean) {
  const coords = parseOklch(parsedHex, h.value);
  l.value = coords.l;
  c.value = coords.c;
  h.value = coords.h;
  const mc = maxChroma(coords.l, coords.h);
  wheelRatio.value = mc > 1e-6 ? Math.min(1, coords.c / mc) : 0;
  emitCurrent(syncHexDraft);
}

function onHexInput(event: Event) {
  const raw = (event.target as HTMLInputElement).value;
  hexDraft.value = raw;

  const candidate = normalizeHexCandidate(raw);
  if (/^#[0-9a-f]{6}$/i.test(candidate)) {
    const parsedHex = parseColorToHex(candidate);
    if (parsedHex) {
      applyParsedHex(parsedHex, false);
    }
  }
}

function commitHexDraft() {
  const candidate = normalizeHexCandidate(hexDraft.value);
  const parsedHex = parseColorToHex(candidate);
  if (parsedHex) {
    applyParsedHex(parsedHex, true);
  } else {
    hexDraft.value = currentHex.value;
  }
}
</script>

<template>
  <button
    ref="triggerRef"
    type="button"
    :class="['oklch-picker-trigger', triggerClass]"
    :aria-label="`${label} color`"
    :aria-expanded="isOpen"
    aria-haspopup="dialog"
    @click="togglePopup"
  >
    <slot />
  </button>

  <Teleport to="body">
    <div
      v-if="isOpen"
      ref="popupRef"
      class="oklch-popup"
      role="dialog"
      :aria-label="`${label} picker`"
      :style="{
        top: `${popupPos.top}px`,
        left: `${popupPos.left}px`,
      }"
    >
      <div
        ref="wheelRef"
        class="oklch-wheel"
        role="application"
        tabindex="0"
        aria-label="OKLCH hue and chroma wheel"
        @pointerdown="onWheelPointerDown"
        @pointermove="onWheelPointerMove"
        @pointerup="onWheelPointerUp"
        @pointercancel="onWheelPointerUp"
        @keydown="onWheelKeyDown"
      >
        <canvas ref="canvasRef" class="oklch-wheel-canvas"></canvas>
        <span
          class="oklch-thumb"
          :style="{
            left: `calc(50% + ${thumbOffset.x}px)`,
            top: `calc(50% + ${thumbOffset.y}px)`,
            backgroundColor: currentHex,
          }"
        ></span>
      </div>

      <div class="oklch-slider-group">
        <div class="oklch-slider-header">
          <span>Lightness</span>
          <code>{{ formattedL.toFixed(2) }}</code>
        </div>
        <div
          ref="lightnessTrackRef"
          class="oklch-slider-track"
          role="slider"
          tabindex="0"
          aria-label="OKLCH lightness"
          aria-valuemin="0"
          aria-valuemax="1"
          :aria-valuenow="formattedL"
          :style="{ background: lightnessGradient }"
          @pointerdown="onLightnessPointerDown"
          @pointermove="onLightnessPointerMove"
          @pointerup="onLightnessPointerUp"
          @pointercancel="onLightnessPointerUp"
          @keydown="onLightnessKeyDown"
        >
          <span
            class="oklch-thumb oklch-slider-thumb"
            :style="{
              left: `${l * 100}%`,
              backgroundColor: currentHex,
            }"
          ></span>
        </div>
      </div>

      <div class="oklch-fields">
        <label class="oklch-field">
          <span>L</span>
          <input
            type="number"
            min="0"
            max="1"
            step="0.01"
            :value="formattedL"
            aria-label="Lightness value"
            @input="onLightnessInput"
            @blur="resetFieldDisplay($event, formattedL)"
          />
        </label>
        <label class="oklch-field">
          <span>C</span>
          <input
            type="number"
            min="0"
            :max="MAX_CHROMA"
            step="0.005"
            :value="formattedC"
            aria-label="Chroma value"
            @input="onChromaInput"
            @blur="resetFieldDisplay($event, formattedC)"
          />
        </label>
        <label class="oklch-field">
          <span>H</span>
          <input
            type="number"
            min="0"
            max="360"
            step="1"
            :value="formattedH"
            aria-label="Hue angle"
            @input="onHueInput"
            @blur="resetFieldDisplay($event, formattedH)"
          />
        </label>
      </div>

      <label class="oklch-hex-row">
        <span
          class="oklch-hex-preview"
          :style="{ backgroundColor: currentHex }"
        ></span>
        <span class="oklch-hex-label">HEX</span>
        <input
          type="text"
          class="oklch-hex-input"
          :value="hexDraft"
          spellcheck="false"
          autocomplete="off"
          aria-label="Hex color output"
          @input="onHexInput"
          @blur="commitHexDraft"
          @keydown.enter.prevent="commitHexDraft"
        />
      </label>
    </div>
  </Teleport>
</template>
