import 'virtual:rulable.css';
import './style.css';

const root = document.documentElement;
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
const themeButton = document.querySelector<HTMLButtonElement>('#theme-toggle')!;
const unit = document.querySelector<HTMLElement>('.unit')!;
const power = document.querySelector<HTMLButtonElement>('#power')!;
const freq = document.querySelector<HTMLElement>('#freq')!;
const modeLabel = document.querySelector<HTMLElement>('#mode')!;
const keys = [...document.querySelectorAll<HTMLButtonElement>('[data-mode]')];

const activeTheme = () =>
  root.dataset.theme ?? (prefersDark.matches ? 'dark' : 'light');

function syncTheme() {
  themeButton.textContent = activeTheme() === 'dark' ? 'Light' : 'Dark';
}

themeButton.addEventListener('click', () => {
  root.dataset.theme = activeTheme() === 'dark' ? 'light' : 'dark';
  syncTheme();
});
prefersDark.addEventListener('change', syncTheme);
syncTheme();

power.addEventListener('click', () => {
  const on = power.getAttribute('aria-pressed') !== 'true';
  power.setAttribute('aria-pressed', String(on));
  unit.toggleAttribute('data-off', !on);
});

for (const key of keys) {
  key.addEventListener('click', () => {
    for (const other of keys) {
      other.setAttribute('aria-pressed', String(other === key));
    }
    modeLabel.textContent = key.dataset.mode ?? '';
  });
}

function setupKnob(el: HTMLElement, onChange: (value: number) => void) {
  let value = Number(el.dataset.value ?? 0);

  const render = () => {
    el.style.setProperty('--angle', `${-135 + value * 270}deg`);
    el.setAttribute('aria-valuenow', String(Math.round(value * 100)));
    onChange(value);
  };
  const set = (next: number) => {
    value = Math.min(1, Math.max(0, next));
    render();
  };

  el.addEventListener('pointerdown', (event) => {
    el.setPointerCapture(event.pointerId);
    let lastY = event.clientY;
    const move = (e: PointerEvent) => {
      set(value + (lastY - e.clientY) / 200);
      lastY = e.clientY;
    };
    const stop = () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', stop);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', stop);
  });
  el.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowUp' || event.key === 'ArrowRight')
      set(value + 0.02);
    if (event.key === 'ArrowDown' || event.key === 'ArrowLeft')
      set(value - 0.02);
  });
  render();
}

setupKnob(document.querySelector<HTMLElement>('#tune')!, (value) => {
  freq.textContent = (87.5 + value * 20.5).toFixed(1);
});
setupKnob(document.querySelector<HTMLElement>('#volume')!, () => {});
