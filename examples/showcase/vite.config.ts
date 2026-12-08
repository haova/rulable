import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    watch: { usePolling: true, interval: 1000 },
  },
  plugins: [vue()],
});
