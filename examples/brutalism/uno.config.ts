import { defineConfig } from 'unocss';
import { inherit, presetHaoVA, ratio } from '../../src/index';

export default defineConfig({
  presets: [
    presetHaoVA({
      light: {
        color: {
          bg: '#f2f2ee',
          surface: '#e5e5df',
          ink: '#080808',
          muted: '#4a4a45',
          border: '#080808',
          accent: '#e02400',
          'on-accent': '#ffffff',
          'on-ink': '$.color.bg',
        },
        spacing: ratio('0.5rem', 1.5, ['xs', 'sm', 'md', 'lg', 'xl']),
        type: {
          caption: '0.75rem',
          size: ratio('1rem', 1.35, ['body', 'lead', 'sub', 'title', 'hero']),
          display: ['Archivo', 'Arial Black', 'sans-serif'],
          mono: ['Space Mono', 'ui-monospace', 'monospace'],
        },
        border: {
          thin: '1px',
          thick: '2px',
          heavy: '4px',
        },
        radius: '0px',
        breakpoint: {
          tablet: '42rem',
          desktop: '64rem',
        },
      },
      dark: inherit('$light', {
        color: {
          bg: '#0a0a0a',
          surface: '#161616',
          ink: '#f5f5f0',
          muted: '#9e9e96',
          border: '#f5f5f0',
          accent: '#ff4d24',
          'on-accent': '#0a0a0a',
          'on-ink': '$.color.bg',
        },
      }),
    }),
  ],
});
