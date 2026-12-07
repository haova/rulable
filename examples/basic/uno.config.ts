import { defineConfig } from 'unocss';
import { inherit, presetHaoVA, ratio, scale } from '../../src/index';

export default defineConfig({
  presets: [
    presetHaoVA({
      light: {
        color: {
          primary: '#0f766e',
          surface: '#ffffff',
          'surface-alt': '#f4f4f5',
          content: '#18181b',
          muted: '#52525b',
          border: '#e4e4e7',
          'on-primary': '$.color.surface',
        },
        spacing: ratio('0.25rem', 2, [
          'tiny',
          'small',
          'medium',
          'large',
          'huge',
        ]),
        type: {
          caption: '0.875rem',
          size: scale('1rem', 0.25, [
            'body',
            'item',
            'section',
            'title',
            'display',
          ]),
          family: ['Inter', 'system-ui', 'sans-serif'],
          heading: ['Fraunces', 'Georgia', 'serif'],
          mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
        },
        radius: ratio('0.25rem', 2, ['sm', 'md', 'lg']),
        breakpoint: ratio('40rem', 1.25, [
          'mobile',
          'tablet',
          'desktop',
          'wide',
        ]),
      },
      dark: inherit('$light', {
        color: {
          primary: '#2dd4bf',
          surface: '#09090b',
          'surface-alt': '#18181b',
          content: '#f4f4f5',
          muted: '#a1a1aa',
          border: '#27272a',
          'on-primary': '#09090b',
        },
      }),
    }),
  ],
});
