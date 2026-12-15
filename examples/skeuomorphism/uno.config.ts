import { defineConfig } from 'unocss';
import {
  type LightSource,
  colorMix,
  gradient,
  inherit,
  list,
  opacity,
  presetRulable,
  ratio,
  shadow,
  svgText,
} from '../../src/index';

const CAST: LightSource = { angle: 'top-left', altitude: 30, diffusion: 0.8 };
const GLINT: LightSource = { angle: 315, altitude: 30, diffusion: 0.2 };

const TIGHT: LightSource = { angle: 'top-left', altitude: 45, diffusion: 0.3 };

const DOWN: LightSource = { angle: 'top', altitude: 0, diffusion: 0 };

function createGradients() {
  const down = { angle: 180 };
  const lit = { type: 'radial', shape: 'circle', at: '35% 30%' } as const;
  return {
    panel: gradient(
      ['$.color.panel-hi', ['$.color.panel', 0.4], '$.color.panel-lo'],
      down,
    ),
    key: gradient(['$.color.panel-hi', '$.color.panel-lo'], down),
    'key-down': gradient(['$.color.panel', '$.color.panel-lo'], down),
    screen: gradient([['#000000', -0.4], '$.color.screen'], down),
    cap: gradient(
      ['$.color.panel-hi', ['$.color.panel', 0.6], '$.color.panel-lo'],
      lit,
    ),
    ring: gradient(
      [
        '$.color.panel-hi',
        ['$.color.panel', 0.25],
        ['$.color.panel-lo', 0.5],
        ['$.color.panel', 0.75],
        '$.color.panel-hi',
      ],
      { type: 'conic', angle: 315 },
    ),
    'led-on': gradient(['#ffffffcc', ['$.color.led', 0.55]], lit),
    'led-off': gradient(['#ffffff88', ['$.color.led-off', 0.55]], lit),
  };
}

function createShadows() {
  return {
    'edge-top': shadow('6px', '$.color.edge-hi', DOWN),
    edge: shadow('14px', '$.color.edge', DOWN),
    key: shadow('3px', '$.color.shade', TIGHT),
    knob: shadow('6px', '$.color.shade', TIGHT),
    dent: shadow('3px', '$.color.shade', TIGHT, { inset: true }),
    contact: shadow(
      '1px',
      '$.color.shade',
      { angle: 'center', altitude: 90 },
      { spread: 1 },
    ),
    float: shadow('28px', '$.color.shade', CAST),
    glint: shadow('3px', '$.color.glint', GLINT),
    pressed: shadow('6px', '$.color.shade', CAST, { inset: true }),
    rim: shadow('3px', '$.color.glint', GLINT, { inset: true }),
    glow: shadow('18px', '$.color.led', 'center'),
  };
}

const logo = () =>
  svgText('RULABLE · HF-80', '$.color.engrave', {
    strokeWidth: 1.4,
    cap: 'round',
    join: 'round',
    letterSpacing: 0.5,
  });

export default defineConfig({
  presets: [
    presetRulable({
      light: {
        color: {
          wood: '#7b4b29',
          'wood-dark': '#4e2d17',
          panel: '#d8dadd',
          'panel-hi': '#f4f5f7',
          'panel-lo': '#aeb2b8',
          ink: '#24272c',
          engrave: '#3a3e45',
          screen: '#14231a',
          'screen-ink': '#7dffa1',
          led: '#ff5a2a',
          'led-off': '#6b2a1a',
          edge: colorMix('$.color.panel-lo', '#000000', 0.45),
          'edge-hi': colorMix('$.color.panel-lo', '#000000', 0.2),
          shade: opacity('#000000', 0.38),
          glint: opacity('#ffffff', 0.85),
        },
        spacing: ratio('0.75rem', 1.6, ['xs', 'sm', 'md', 'lg', 'xl']),
        type: {
          sans: list(['Helvetica Neue', 'Arial', 'sans-serif']),
          mono: list(['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace']),
        },
        radius: { panel: '1.25rem', key: '0.6rem' },
        gradient: createGradients(),
        shadow: createShadows(),
        logo: logo(),
      },
      dark: inherit('$light', {
        logo: logo(),
        color: {
          wood: '#2c1a0e',
          'wood-dark': '#170d06',
          panel: '#3b3e44',
          'panel-hi': '#555961',
          'panel-lo': '#25272b',
          ink: '#e8eaee',
          engrave: '#c3c7ce',
          screen: '#08140c',
          'screen-ink': '#6dffa0',
          led: '#ff7a4a',
          'led-off': '#4a2417',
          edge: colorMix('$.color.panel-lo', '#000000', 0.5),
          'edge-hi': colorMix('$.color.panel-lo', '#000000', 0.25),
          shade: opacity('#000000', 0.7),
          glint: opacity('#ffffff', 0.14),
        },
        gradient: createGradients(),
        shadow: createShadows(),
      }),
    }),
  ],
});
