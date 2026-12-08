import { defineConfig } from 'unocss';
import {
  type LightSource,
  WCAG_CONTRAST,
  colorMix,
  content,
  contrastColor,
  inherit,
  presetRulable,
  ratio,
  rotateHue,
  shadow,
  surface,
  svgText,
} from '../../src/index';

const LIGHT: LightSource = {
  angle: 'top-left',
  altitude: 0,
  diffusion: 0,
};

function createShadows() {
  return {
    sm: shadow('4px', '$.color.ink', LIGHT),
    md: shadow('6px', '$.color.ink', LIGHT),
    lg: shadow('8px', '$.color.ink', LIGHT),
    plum: shadow('8px', '$.color.plum', LIGHT),
    butter: shadow('8px', '$.color.butter', LIGHT),
    cobalt: shadow('8px', '$.color.cobalt', LIGHT),
    magenta: shadow('10px', '$.color.magenta', LIGHT),
    emerald: shadow('10px', '$.color.emerald', LIGHT),
  };
}

export default defineConfig({
  presets: [
    presetRulable(
      {
        light: {
          color: {
            cream: surface('light', 'hex', '#fff5e4'),
            paper: surface('light'),
            ink: content('light', 'hex', '#441366'),
            muted: contrastColor(
              colorMix('$.color.cream', '$.color.ink', 0.65),
              '$.color.cream',
              WCAG_CONTRAST.AA,
            ),
            butter: '#ffd447',
            magenta: '#e6226b',
            cobalt: rotateHue('$.color.magenta', -105),
            emerald: rotateHue('$.color.magenta', 155),
            tangerine: rotateHue('$.color.butter', -45),
            plum: colorMix('$.color.ink', '$.color.magenta', 0.25),
            'hero-from': colorMix('$.color.cream', '$.color.paper', 0.5),
            'hero-to': '$.color.butter',
            'on-dark': content('dark', 'hex', '#fff5e4'),
            'on-bright': '$.color.ink',
          },
          spacing: ratio('0.5rem', 1.5, ['xs', 'sm', 'md', 'lg', 'xl']),
          type: {
            size: ratio('0.875rem', 1.3, [
              'xs',
              'sm',
              'base',
              'lg',
              'xl',
              '2xl',
            ]),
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
          shadow: createShadows(),
          logo: svgText('SuperFLORA', '$.color.magenta', {
            strokeWidth: 1.15,
            bulge: 1.15,
            skew: -0.08,
            jitter: 0.18,
            letterSpacing: 0.4,
            cap: 'round',
            join: 'round',
          }),
        },
        dark: inherit('$light', {
          logo: svgText('SuperFLORA', '$.color.magenta', {
            strokeWidth: 1.15,
            bulge: 1.15,
            skew: -0.08,
            jitter: 0.18,
            letterSpacing: 0.4,
            cap: 'round',
            join: 'round',
          }),
          color: {
            cream: surface('dark', 'hex', '#441366'),
            paper: colorMix('$.color.cream', '$.color.plum', 0.45),
            ink: content('dark', 'hex', '#fff5e4'),
            muted: contrastColor(
              colorMix('$.color.cream', '$.color.ink', 0.7),
              '$.color.cream',
              WCAG_CONTRAST.AA,
            ),
            butter: contrastColor(
              '$light.color.butter',
              '$.color.cream',
              WCAG_CONTRAST.AA,
            ),
            magenta: contrastColor(
              '$light.color.magenta',
              '$.color.cream',
              WCAG_CONTRAST.AA,
            ),
            cobalt: contrastColor(
              '$light.color.cobalt',
              '$.color.cream',
              WCAG_CONTRAST.AA,
            ),
            emerald: contrastColor(
              '$light.color.emerald',
              '$.color.cream',
              WCAG_CONTRAST.AA,
            ),
            tangerine: contrastColor(
              '$light.color.tangerine',
              '$.color.cream',
              WCAG_CONTRAST.AA,
            ),
            plum: colorMix('$.color.cream', '$.color.magenta', 0.25),
            'hero-from': colorMix('$.color.cream', '$.color.plum', 0.6),
            'hero-to': colorMix('$.color.plum', '$.color.magenta', 0.35),
            'on-dark': '$.color.ink',
            'on-bright': '$.color.cream',
          },
          shadow: createShadows(),
        }),
      },
      { snap: ['1px', '0.125rem'] },
    ),
  ],
});
