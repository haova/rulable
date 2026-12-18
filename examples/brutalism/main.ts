import 'virtual:rulable.css';
import './style.css';

const root = document.documentElement;
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
const toggleButton = document.querySelector<HTMLButtonElement>('#theme-toggle');
const notifyForm = document.querySelector<HTMLFormElement>('#drop-form');
const notifyInput = document.querySelector<HTMLInputElement>('#drop-email');
const notifyStatus = document.querySelector<HTMLElement>('#drop-status');

function syncThemeLabel() {
  if (!toggleButton) return;
  const active = root.dataset.theme ?? (prefersDark.matches ? 'dark' : 'light');
  toggleButton.textContent = active === 'dark' ? 'MODE: LIGHT' : 'MODE: DARK';
}

toggleButton?.addEventListener('click', () => {
  const current =
    root.dataset.theme ?? (prefersDark.matches ? 'dark' : 'light');
  root.dataset.theme = current === 'dark' ? 'light' : 'dark';
  syncThemeLabel();
});

prefersDark.addEventListener('change', () => {
  if (!root.dataset.theme) syncThemeLabel();
});

notifyForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!notifyInput || !notifyStatus) return;
  const value = notifyInput.value.trim();
  if (!value) return;
  notifyStatus.textContent = `CONFIRMED // ${value.toUpperCase()} QUEUED FOR DROP 09`;
  notifyInput.value = '';
});

syncThemeLabel();
