# Changelog

## 1.1.0

- Added `options` parameter to `presetRulable(tokens, options?)` (`reset`, `defaultTheme`, `mediaVar`, `utilities`).
- Added `bg-*`, `text-*`, `border-*`, `outline-*`, `css-[...]`, and `<breakpoint>:*` utilities.
- Renamed `Relationship` to `Rule` (`isRule`, `src/rules/`, docs, and tests).
- Narrowed public exports in `src/index.ts` and `src/rules/index.ts` to user-facing APIs (`presetRulable`, `Rule`, `WCAG_CONTRAST`, and built-in rules).
- Updated docs, tests, showcase, and theme examples (`minimalism`, `brutalism`, `maximalism`).

## 1.0.0

- Initial release of `rulable` (`presetRulable`).
- Theme-first config with `$` dependency resolution (`breakdown` -> `sort` -> `resolve`) and nested `args` / `children` support.
- Built-in rules: `direct`, `inherit`, `scale`, `ratio`, `list`, `color`, `surface`, `content`, `colorMix`, `contrastColor`, `rotateHue`, `harmony`, and `opacity`.
- Standard CSS output (`resetCSS()`, `toCSS()`, `flattenVars()`) and build-time `@media` CSS variable resolution.
- Showcase and theme examples (`minimalism`, `brutalism`, `maximalism`).
