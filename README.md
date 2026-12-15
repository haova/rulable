# Rulable

_A Configurable Styling Framework_

[Showcase](https://rulable.haova.me/showcase/)

**Table of Contents**

- [Examples](#examples)
- [Usage](#usage)
- [Goals](#goals)
- [Config](#config)
- [Anchors](#anchors)
- [Rules](#rules)
- [Utilities](#utilities)
- [Custom Rules](#custom-rules)
- [Documentation](#documentation)
- [License](#license)

## Examples

- [Minimalism](https://rulable.haova.me/minimalism/) - Personal page with theme-adapted typography, spacing, and layout.
- [Brutalism](https://rulable.haova.me/brutalism/) - Industrial fashion landing page with exposed grid borders and marquee.
- [Maximalism](https://rulable.haova.me/maximalism/) - Flower shop with layered colors, mixed typefaces, and patterns.
- [Skeuomorphism](https://rulable.haova.me/skeuomorphism/) - Hi-fi receiver with 2.5D lighting, raised and recessed controls.

## Usage

**CSS**

```bash
npm i -D rulable
```

```ts
import { inherit, ratio, rulable } from 'rulable';

const css = rulable(
  {
    light: {
      color: { surface: '#ffffff', primary: '#0f766e' },
      spacing: ratio('0.25rem', 2, ['sm', 'md', 'lg']),
    },
    dark: inherit('$light', {
      color: { surface: '#09090b', primary: '#2dd4bf' },
    }),
  },
  { reset: true, defaultTheme: 'light' },
);
```

Inject `css` into HTML (or write it to a `.css` file and link/import it):

```ts
const style = document.createElement('style');
style.textContent = css;
document.head.appendChild(style);
```

Use generated variables (`--color-surface`) or switch themes via `document.documentElement.dataset.theme = 'dark'`.

**UnoCSS**

```bash
npm i -D rulable unocss
```

Configure `uno.config.ts` and import `'virtual:uno.css'` in your app entry:

```ts
import { defineConfig } from 'unocss';
import { presetRulable } from 'rulable';

export default defineConfig({
  presets: [
    presetRulable(
      {
        light: {
          color: { surface: '#ffffff' },
          breakpoint: { mobile: '40rem' },
        },
      },
      { utilities: true }, // default: true
    ),
  ],
});
```

Use generated variables (`--color-surface`), utilities (`bg-surface`, `mobile:css-[display:flex]`), or switch themes via `document.documentElement.dataset.theme = 'dark'`.

## Goals

- **Coherent by rule.** A modern CSS reset, composable rules, and standard CSS output give every project a solid foundation without imposing a fixed token schema.
- **Expressive by theme.** Every theme owns its own anchors and rules, shaping color, space, and rhythm to convey a distinct mood.
- **Limitless by design.** Every default - from anchors to rule parameters - can be configured or overridden, with safe fallbacks that keep the system resilient.

## Config

```text
{
  <theme>: {
    <name-1>: {
      <name-2>: <value> | <$ref> | <rule>
    }
  }
}
```

**Specific `<theme>`**

Every theme is emitted on `:root[data-theme='<theme>']`.

- `light` - default theme, also emitted on `:root`.
- `dark` - also emitted on `@media (prefers-color-scheme: dark)` for `:root:not([data-theme])`.

**Specific `<name-1>`**

- `breakpoint` - resolved at build time from the default theme inside `@media (...)` and generates `<breakpoint>:<utility>` responsive variants.
- `color` - generates color utility classes referencing `--color-<name>`.

## Anchors

**Specific Anchors**

An anchor can be a literal value provided directly (e.g. `#ffffff`, `0.25rem`, `16`).

**Dynamic Anchors**

An anchor can also reference another value dynamically using `$`:

| Reference                    | Description                                                |
| ---------------------------- | ---------------------------------------------------------- |
| `$.<name-1>.<name-2>`        | Value within the current theme (e.g. `$.color.surface`).   |
| `$<theme>.<name-1>.<name-2>` | Value from a specific theme (e.g. `$light.color.primary`). |

A `$` reference resolves to the target's computed value (not its rule), evaluated once in dependency order.

## Rules

```text
1. Rule:    value = rule(anchor, parameter)
2. Config:  <name>: <rule>(<...anchors>, <...parameters>)
3. Output:  --<name-path>: <computed value>;
```

| Component | Role                                  |
| --------- | ------------------------------------- |
| Anchor    | Base value for derivation             |
| Parameter | Controls how the value is derived     |
| Rule      | Transforms an anchor with a parameter |

**Built-in Rules**

| Rule                               | Description                                                |
| ---------------------------------- | ---------------------------------------------------------- |
| `direct(val)`                      | Returns a literal value unchanged.                         |
| `inherit(target, children)`        | Inherits a base object and deep-merges overrides.          |
| `dimension(val, unitOrOptions?)`   | Parses/snaps a length or unit value into a `Dimension`.    |
| `scale(anchor, step, steps)`       | Linear scale (array or named object).                      |
| `ratio(anchor, factor, steps)`     | Geometric scale (array or named object).                   |
| `list(anchor, separator?)`         | Joins an array into a separated `List`.                    |
| `color(anchor, fmt)`               | Converts a color (`oklch`, `hex`, `rgb`, `rgba`).          |
| `surface(theme, fmt, tint)`        | Derives a `light`/`dark` surface color w. optional `tint`. |
| `content(theme, fmt, tint)`        | Derives a `light`/`dark` content color w. optional `tint`. |
| `colorMix(c1, c2, amt, fmt)`       | Mixes two colors in OKLCH by `amt` (`0`–`1`).              |
| `contrastColor(c, ag, dL, fmt)`    | Adjusts lightness in OKLCH to meet `dL` contrast.          |
| `rotateHue(c, deg, fmt)`           | Rotates OKLCH hue by `deg` within sRGB gamut.              |
| `harmony(c, type, names, fmt)`     | Generates a color harmony palette.                         |
| `opacity(c, alpha, fmt)`           | Sets alpha (`0`–`1`) on a color.                           |
| `shadow(elev, color?, l?, opts?)`  | Computes a shadow using 2.5D lighting.                     |
| `leading(size, options?)`          | Computes leading inversely from size or scale.             |
| `tracking(size, options?)`         | Computes tracking logarithmically from size/scale.         |
| `svg(content)`                     | Encodes SVG markup as a CSS data URI.                      |
| `svgText(text, color, seed?, bg?)` | Generates a single-line glyph SVG data URI.                |

## Utilities

When `utilities` is enabled (default `true`), `presetRulable` generates utility classes and responsive variants from the default theme:

| Class                    | Output                                     | Notes                |
| ------------------------ | ------------------------------------------ | -------------------- |
| `bg-<color.name>`        | `background-color: var(--color-<name>);`   | From `<theme>.color` |
| `text-<color.name>`      | `color: var(--color-<name>);`              | From `<theme>.color` |
| `border-<color.name>`    | `border-color: var(--color-<name>);`       | From `<theme>.color` |
| `outline-<color.name>`   | `outline-color: var(--color-<name>);`      | From `<theme>.color` |
| `css-[<prop>:<value>]`   | `<prop>: <value>;`                         |                      |
| `<breakpoint>:<utility>` | `@media (min-width: <breakpoint>) { ... }` |                      |

## Custom Rules

A rule is an object with `args`, optional `children`, and `resolve(...args, children?)`. Any `$` references or nested rules inside `args` and `children` are resolved before `resolve` runs:

```ts
function resolveRule(anchor, param, children) {
  /* ... */
}

function customRule(anchor, param, children) {
  return {
    args: [anchor, param],
    children,
    resolve: resolveRule,
  };
}
```

## Documentation

- [Usage Guide](https://github.com/haova/rulable/blob/master/docs/usage.md) - Pure CSS & UnoCSS setup, options (`snap`, `reset`, `defaultTheme`), themes, and custom rules.
- [Rules Reference](https://github.com/haova/rulable/blob/master/docs/rules.md) - Full reference for all built-in rules (`dimension`, `shadow`, color, scale, list, SVG).
- [Color Specification](https://github.com/haova/rulable/blob/master/docs/color.md) - OKLCH contrast and surface/content lightness model.
- [Effect Specification](https://github.com/haova/rulable/blob/master/docs/effect.md) - 2.5D directional lighting model and shadow formulas.
- [Typography Specification](https://github.com/haova/rulable/blob/master/docs/typography.md) - 2D spatial spacing model for size, leading, and tracking.

## License

[MIT](https://github.com/haova/rulable/blob/master/LICENSE)
