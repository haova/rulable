import { defineConfig } from 'unocss';
import { presetHaoVA, ratio } from '../../src/index';

export default defineConfig({
  presets: [
    presetHaoVA({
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
