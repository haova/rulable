import 'virtual:rulable.css';
import './style.css';

const root = document.documentElement;
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
const toggleButton = document.querySelector<HTMLButtonElement>('#theme-toggle');
let switchTimer: number | undefined;

function syncLabel() {
  if (!toggleButton) return;
  const active = root.dataset.theme ?? (prefersDark.matches ? 'dark' : 'light');
  toggleButton.textContent = active === 'dark' ? 'Light' : 'Dark';
  toggleButton.setAttribute(
    'aria-label',
    `Switch to ${active === 'dark' ? 'light' : 'dark'} theme`,
  );
}

function triggerThemeTransition() {
  window.clearTimeout(switchTimer);
  root.classList.remove('theme-switching');
  void root.offsetWidth;
  root.classList.add('theme-switching');
  switchTimer = window.setTimeout(() => {
    root.classList.remove('theme-switching');
  }, 480);
}

toggleButton?.addEventListener('click', () => {
  const current =
    root.dataset.theme ?? (prefersDark.matches ? 'dark' : 'light');
  triggerThemeTransition();
  root.dataset.theme = current === 'dark' ? 'light' : 'dark';
  syncLabel();
});

prefersDark.addEventListener('change', () => {
  if (!root.dataset.theme) syncLabel();
});

syncLabel();
