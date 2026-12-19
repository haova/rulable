import { resolve } from 'node:path';
import { createExampleConfig } from '../vite.config.base.ts';

export default createExampleConfig(resolve(import.meta.dirname, 'style.css'));
