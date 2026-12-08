import { ratio, rulable, svgText } from '../../src/index';
import './style.css';
import { createApp } from 'vue';
import App from './App.vue';

const style = document.createElement('style');
style.textContent = rulable({
  light: {
    asset: {
      logo: svgText('RULABLE', '#0f766e'),
    },
    breakpoint: ratio('40rem', 1.25, ['mobile', 'tablet', 'desktop', 'wide']),
  },
});
document.head.appendChild(style);

createApp(App).mount('#app');
