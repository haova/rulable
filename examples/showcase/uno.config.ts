import { defineConfig } from 'unocss';
import { presetRulable, ratio } from '../../src/index';

export default defineConfig({
  presets: [
    presetRulable({
      light: {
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
