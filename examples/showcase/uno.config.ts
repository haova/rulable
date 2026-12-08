import { defineConfig } from 'unocss';
import { presetRulable, ratio, svgText } from '../../src/index';

export default defineConfig({
  presets: [
    presetRulable({
      light: {
        asset: {
          logo: svgText('RULABLE', '#0f766e'),
        },
        breakpoint: ratio('40rem', 1.25, [
          'mobile',
          'tablet',
          'desktop',
          'wide',
        ]),
      },
    }),
  ],
});
