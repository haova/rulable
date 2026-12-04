import { toCSS, resolve } from '../src/index.ts';

console.log(toCSS(resolve({
    light: {
        color: {
            primary: '#ccff00',
            accent: '$.color.primary'
        }
    },
    dark: '$light.color'
})));


