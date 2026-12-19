import { readFileSync } from 'node:fs';
import { parse } from '../../src/index';
import { createExampleConfig } from '../vite.config.base.ts';

const css = readFileSync(new URL('./style.css', import.meta.url), 'utf8');

const { config, options } = parse(css);

export default createExampleConfig(config, options);
