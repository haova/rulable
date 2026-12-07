import vue from '@vitejs/plugin-vue';
import { mergeConfig } from 'vite';
import { createExampleConfig } from '../vite.config.base.ts';

export default mergeConfig(createExampleConfig(import.meta.url), {
  plugins: [vue()],
});
