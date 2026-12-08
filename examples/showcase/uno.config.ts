import { defineConfig } from 'unocss';
import { presetRulable, ratio, svg } from '../../src/index';

export default defineConfig({
  presets: [
    presetRulable({
      light: {
        asset: {
          logo: svg('RULABLE', '#0f766e'),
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
