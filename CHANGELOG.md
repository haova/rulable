# Changelog

## 2.0.0 (Unreleased)

- Added `gradient` rule (`linear`, `radial`, `conic`; OKLCH interpolation by default).
- Added `skeuomorphism` example and migrated `minimalism` to `@theme` / `@options` in CSS.
- Added `rulable` CLI (`src/cli.ts`) and `css` option.
- Added `@theme` / `@options` CSS parser (`parse()` returning `{ config, options }`).
- Redesigned core around flat `Theme` / `Style` (`Value` entries), `defaultTheme` inheritance in `resolve()`, `emit()`, and `utility()` generation.
- Fixed `toCSS()` to skip redundant `@media (prefers-color-scheme: dark)` when `defaultTheme` is `'dark'`, and diff secondary themes.
- Removed `presetRulable`, `unocss` dependency, `compose()`, and `inherit()`.

## 1.2.1

- Added `leading` and `tracking` typography rules (`resolveLeading`, `resolveTracking`) with `docs/typography.md`.
- Updated `minimalism` example (`px` type scale, `leading`, `tracking`, `snap: ['1px']`).
- Added interactive Typography playground (`EN`, `VI`, `日本語`, `中文`) to `showcase`.

## 1.2.0

- Added `shadow` rule with 2.5D polar lighting (`angle`, `altitude`, `diffusion`), `inset`, and `spread` support.
- Added `snap` option (`string[]`) to `rulable` and `presetRulable` for unit step rounding.
- Added `dimension` rule and `Dimension` class for shared unit parsing, snapping, and formatting across rules (`scale`, `ratio`, `shadow`).
- Updated `presetRulable` to call `rulable()` directly and updated `maximalism` example to use `shadow` and `snap: ['1px', '0.125rem']`.
- Added `docs/usage.md`, `docs/rules.md`, `docs/effect.md`, updated `README.md`, and added MIT `LICENSE`.

## 1.1.0

- Added standalone pure-CSS adapter `rulable(tokens, options?)` (`reset`, `defaultTheme`) without UnoCSS.
- Added `options` to `presetRulable(tokens, options?)` (`reset`, `defaultTheme`, `mediaVar`, `utilities`).
- Added `bg-*`, `text-*`, `border-*`, `outline-*`, `css-[...]`, and `<breakpoint>:*` utilities.
- Added `svg()` rule for parameterized single-line SVG logos (`A–Z`, `a–z`, `0–9`, common symbols) and `scripts/extract-skeletons.mjs`.
- Renamed `Relationship` to `Rule` and narrowed public exports in `src/index.ts` and `src/rules/index.ts`.
- Replaced color inputs in the showcase with an OKLCH color wheel popup, added the SVG playground, and switched the showcase to `rulable()`.
- Updated docs, tests, and theme examples (`minimalism`, `brutalism`, `maximalism`).

## 1.0.0

- Initial release of `rulable` (`presetRulable`).
- Theme-first config with `$` dependency resolution (`breakdown` -> `sort` -> `resolve`) and nested `args` / `children` support.
- Built-in rules: `direct`, `inherit`, `scale`, `ratio`, `list`, `color`, `surface`, `content`, `colorMix`, `contrastColor`, `rotateHue`, `harmony`, and `opacity`.
- Standard CSS output (`resetCSS()`, `toCSS()`, `flattenVars()`) and build-time `@media` CSS variable resolution.
- Showcase and theme examples (`minimalism`, `brutalism`, `maximalism`).
