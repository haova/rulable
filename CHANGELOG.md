# Changelog

## 1.1.0

- Added `options` parameter to `presetRulable(tokens, options?)` (`reset`, `defaultTheme`, `mediaVar`, `utilities`).
- Added `bg-*`, `text-*`, `border-*`, `outline-*`, `css-[...]`, and `<breakpoint>:*` utilities.
- Updated docs and theme examples (`minimalism`, `brutalism`, `maximalism`).

## 1.0.0

- Initial release of `rulable` (`presetRulable`).
- Theme-first config with `$` dependency resolution (`breakdown` -> `sort` -> `resolve`) and nested `args` / `children` support.
- Built-in relationships: `direct`, `inherit`, `scale`, `ratio`, `list`, `color`, `surface`, `content`, `colorMix`, `contrastColor`, `rotateHue`, `harmony`, and `opacity`.
- Standard CSS output (`resetCSS()`, `toCSS()`, `flattenVars()`) and build-time `@media` CSS variable resolution.
- Showcase and theme examples (`minimalism`, `brutalism`, `maximalism`).
