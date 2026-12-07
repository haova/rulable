import { defineConfig } from 'unocss';
import { inherit, presetHaoVA, ratio, scale } from '../../src/index';

export default defineConfig({
  presets: [
    presetHaoVA({
      light: {
        color: {
          bg: '#fbfbfa',
          fg: '#1a1a19',
          muted: '#73736e',
          rule: 'transparent',
        },
        spacing: ratio('0.75rem', 2, ['sm', 'md', 'lg', 'xl']),
        type: {
          size: scale('0.9375rem', 0.125, ['sm', 'base', 'lg']),
          family: ['system-ui', '-apple-system', 'sans-serif'],
          leading: 1.7,
          tracking: '-0.01em',
          heading: 500,
        },
        layout: {
          measure: '36rem',
          columns: '1fr',
          offset: 'auto',
          'band-pad': '0',
        },
        breakpoint: {
          desktop: '48rem',
        },
        motion: {
          duration: '320ms',
          ease: 'cubic-bezier(0.22, 1, 0.36, 1)',
        },
      },
      dark: inherit('$light', {
        color: {
          bg: '#121211',
          fg: '#dcdcd6',
          muted: '#888881',
          rule: '#242421',
        },
        spacing: ratio('0.9375rem', 2, ['sm', 'md', 'lg', 'xl']),
        type: {
          leading: 1.85,
          tracking: '0.01em',
          heading: 400,
        },
        layout: {
          measure: '46rem',
          columns: '8.5rem minmax(0, 1fr)',
          offset: '2',
          'band-pad': '$.spacing.md',
        },
      }),
    }),
  ],
});
