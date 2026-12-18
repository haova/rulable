import 'virtual:rulable.css';
import './style.css';

const root = document.documentElement;
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
const toggleButton = document.querySelector<HTMLButtonElement>('#theme-toggle');
const stickerButtons =
  document.querySelectorAll<HTMLButtonElement>('.sticker-pick');
const countEl = document.querySelector<HTMLElement>('#sticker-count');
const rsvpForm = document.querySelector<HTMLFormElement>('#zine-form');
const rsvpInput = document.querySelector<HTMLInputElement>('#zine-email');
const rsvpStatus = document.querySelector<HTMLElement>('#zine-status');

function syncThemeLabel() {
  if (!toggleButton) return;
  const active = root.dataset.theme ?? (prefersDark.matches ? 'dark' : 'light');
  toggleButton.textContent = active === 'dark' ? 'DAYLIGHT' : 'MIDNIGHT';
}

function syncStickerCount() {
  if (!countEl) return;
  const selected = document.querySelectorAll('.sticker-pick.is-picked').length;
  countEl.textContent = `${selected}/4 STEMS PICKED`;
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

for (const button of stickerButtons) {
  button.addEventListener('click', () => {
    button.classList.toggle('is-picked');
    syncStickerCount();
  });
}

rsvpForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!rsvpInput || !rsvpStatus) return;
  const email = rsvpInput.value.trim();
  if (!email) return;
  rsvpStatus.textContent = `TODAY'S STEM MENU SENT TO ${email.toUpperCase()} — FRESH BLOOMS AWAIT!`;
  rsvpInput.value = '';
});

syncThemeLabel();
syncStickerCount();
