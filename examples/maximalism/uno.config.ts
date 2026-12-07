import { defineConfig } from 'unocss';
import { inherit, presetHaoVA, ratio } from '../../src/index';

export default defineConfig({
  presets: [
    presetHaoVA({
      light: {
        color: {
          cream: '#fff5e4',
          paper: '#ffffff',
          ink: '#1a0e24',
          muted: '#573b66',
          butter: '#ffd447',
          magenta: '#e6226b',
          cobalt: '#2244e8',
          emerald: '#0e8a62',
          tangerine: '#ff5d1a',
          plum: '#441366',
          'hero-from': '#fff8eb',
          'hero-to': '$.color.butter',
          'on-dark': '#fff8ec',
          'on-bright': '#1a0e24',
        },
        spacing: ratio('0.5rem', 1.5, ['xs', 'sm', 'md', 'lg', 'xl']),
        type: {
          size: ratio('0.875rem', 1.3, ['xs', 'sm', 'base', 'lg', 'xl', '2xl']),
          serif: ['Playfair Display', 'Georgia', 'serif'],
          sans: ['Bricolage Grotesque', 'system-ui', 'sans-serif'],
          mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
        },
        radius: {
          card: '1.25rem',
          pill: '999px',
          arch: '999px 999px 1rem 1rem',
        },
        breakpoint: {
          tablet: '44rem',
          desktop: '64rem',
        },
      },
      dark: inherit('$light', {
        color: {
          cream: '#140a20',
          paper: '#221236',
          ink: '#fff4e1',
          muted: '#cbb6dc',
          butter: '#ffcf38',
          magenta: '#ff478a',
          cobalt: '#5b78ff',
          emerald: '#20d49a',
          tangerine: '#ff7a3d',
          plum: '#2e164a',
          'hero-from': '#2b1246',
          'hero-to': '#5e1758',
          'on-dark': '#fff8ec',
          'on-bright': '#140a20',
        },
      }),
    }),
  ],
});
