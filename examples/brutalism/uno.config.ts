import { defineConfig } from 'unocss';
import {
  WCAG_CONTRAST,
  colorMix,
  content,
  contrastColor,
  inherit,
  presetRulable,
  ratio,
  surface,
  svgText,
} from '../../src/index';

export default defineConfig({
  presets: [
    presetRulable({
      light: {
        color: {
          bg: surface('light', 'hex', '#f2f2ee'),
          surface: colorMix('$.color.bg', '$.color.ink', 0.08),
          ink: content('light', 'hex', '#f2f2ee'),
          muted: contrastColor(
            colorMix('$.color.bg', '$.color.ink', 0.65),
            '$.color.bg',
            WCAG_CONTRAST.AA,
          ),
          border: '$.color.ink',
          accent: '#e02400',
          'on-accent': contrastColor(
            content('dark'),
            '$.color.accent',
            WCAG_CONTRAST.AA_LARGE,
          ),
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
        logo: svgText('ARKIV-09', '$.color.ink', {
          strokeWidth: 1.3,
          cap: 'square',
          join: 'miter',
          letterSpacing: 0.5,
        }),
      },
      dark: inherit('$light', {
        logo: svgText('ARKIV-09', '$.color.ink', {
          strokeWidth: 1.3,
          cap: 'square',
          join: 'miter',
          letterSpacing: 0.5,
        }),
        color: {
          bg: surface('dark'),
          surface: colorMix('$.color.bg', '$.color.ink', 0.06),
          ink: content('dark', 'hex', '#f5f5f0'),
          muted: contrastColor(
            colorMix('$.color.bg', '$.color.ink', 0.6),
            '$.color.bg',
            WCAG_CONTRAST.AA,
          ),
          border: '$.color.ink',
          accent: contrastColor(
            '#ff4d24',
            '$.color.bg',
            WCAG_CONTRAST.AA_LARGE,
          ),
          'on-accent': contrastColor(
            content('light'),
            '$.color.accent',
            WCAG_CONTRAST.AA,
          ),
          'on-ink': '$.color.bg',
        },
      }),
    }),
  ],
});
