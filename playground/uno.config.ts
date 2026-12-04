import { defineConfig } from 'unocss';
import { inherit, presetHaoVA, scale } from '../src/index';

export default defineConfig({
  presets: [
    presetHaoVA({
      light: {
        color: {
          surface: '#ffffff',
          content: '#222222',
        },
        breakpoint: scale('40rem', 40, ['mobile', 'tablet', 'desktop', 'wide']),
      },
      dark: inherit('$light', {
        color: {
          surface: '#111111',
          content: '#eeeeee',
        },
      }),
    }),
  ],
});
