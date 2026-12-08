import { defineConfig } from 'unocss';
import {
  WCAG_CONTRAST,
  colorMix,
  content,
  contrastColor,
  inherit,
  leading,
  presetRulable,
  ratio,
  scale,
  surface,
  svgText,
  tracking,
} from '../../src/index';

export default defineConfig({
  presets: [
    presetRulable(
      {
        light: {
          color: {
            bg: surface('light', 'hex', '#fbfbfa'),
            fg: content('light', 'hex', '#fbfbfa'),
            muted: contrastColor(
              colorMix('$.color.bg', '$.color.fg', 0.5),
              '$.color.bg',
              WCAG_CONTRAST.AA_LARGE,
            ),
            rule: 'transparent',
          },
          spacing: ratio('0.75rem', 2, ['sm', 'md', 'lg', 'xl']),
          type: {
            size: scale('15px', 2, ['sm', 'base', 'lg']),
            family: ['system-ui', '-apple-system', 'sans-serif'],
            leading: leading('$.type.size', {
              baseSize: '$.type.size.base',
              base: 1.7,
            }),
            tracking: tracking('$.type.size', {
              baseSize: '$.type.size.base',
              base: '-0.01em',
            }),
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
          logo: svgText('HaoVA', '$.color.fg', {
            strokeWidth: 0.75,
            letterSpacing: 0.3,
            cap: 'round',
            join: 'round',
          }),
        },
        dark: inherit('$light', {
          logo: svgText('HaoVA', '$.color.fg', {
            strokeWidth: 0.75,
            letterSpacing: 0.3,
            cap: 'round',
            join: 'round',
          }),
          color: {
            bg: surface('dark', 'hex', '#f5f5f0'),
            fg: colorMix('$.color.bg', content('dark', 'hex', '#f5f5f0'), 0.85),
            muted: contrastColor(
              colorMix('$.color.bg', '$.color.fg', 0.5),
              '$.color.bg',
              WCAG_CONTRAST.AA_LARGE,
            ),
            rule: colorMix('$.color.bg', '$.color.fg', 0.12),
          },
          spacing: ratio('0.9375rem', 2, ['sm', 'md', 'lg', 'xl']),
          type: {
            leading: leading('$light.type.size', {
              baseSize: '$light.type.size.base',
              base: 1.85,
              baseTracking: '0.01em',
            }),
            tracking: tracking('$light.type.size', {
              baseSize: '$light.type.size.base',
              base: '0.01em',
            }),
            heading: 400,
          },
          layout: {
            measure: '46rem',
            columns: '8.5rem minmax(0, 1fr)',
            offset: '2',
            'band-pad': '$.spacing.md',
          },
        }),
      },
      { snap: ['1px'] },
    ),
  ],
});
