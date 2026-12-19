# Rulable

_A Configurable CSS-First Styling Framework_

[Showcase](https://rulable.haova.me/showcase/)

**Table of Contents**

- [Examples](#examples)
- [Usage](#usage)
- [Flow](#flow)
- [Goals](#goals)
- [Config & Themes](#config--themes)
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

```bash
npm i -D rulable
```

### CSS-First + CLI

Write `@options` and `@theme` blocks directly in a CSS file:

```css
@options {
  reset: true;
  defaultTheme: light;
  snap: [1px];
}

@theme light {
  color {
    surface: utility(background-color, #ffffff);
    primary: #0f766e;
  }
  spacing: ratio(0.25rem, 2, [sm, md, lg]);
}

@theme dark {
  color {
    surface: #09090b;
    primary: #2dd4bf;
  }
}
```

Compile it with the `rulable` CLI:

```bash
# Write generated CSS to a separate file
npx rulable -i tokens.css -o style.css

# Or update in place (injects between /* generated:start */ and /* generated:end */)
npx rulable -i style.css -o style.css

# Or print to stdout
npx rulable -i tokens.css
```

### JavaScript / TypeScript API

You can also parse CSS sources or pass a `Config` object directly:

```ts
import { parse, ratio, rulable, utility } from 'rulable';

// From CSS source
const { config, options } = parse(cssSource);
const out = rulable(config, options);

// Or directly from a Config object
const css = rulable(
  {
    light: {
      color: {
        surface: utility('background-color', '#ffffff'),
        primary: '#0f766e',
      },
      spacing: ratio('0.25rem', 2, ['sm', 'md', 'lg']),
    },
    dark: {
      color: { surface: '#09090b', primary: '#2dd4bf' },
    },
  },
  { reset: true, defaultTheme: 'light' },
);
```

Use generated CSS variables (`--color-surface`, `--spacing-md`), utility classes, or switch themes via `document.documentElement.dataset.theme = 'dark'`.

## Flow

```text
@theme / @options (CSS) --[parse()]--> Config, Options --[resolve()]--> Theme (Style) --[emit()]--> CSS
                                             |                                                       ^ |- tokens (--var)
                                             |                                                       | '- utilities (.class)
                                             '----------------------[rulable()]----------------------'
```

- `parse(css)` — Compiles `@theme` and `@options` CSS blocks into `{ config, options }`.
- `resolve(config, options)` — Inherits missing entries from `defaultTheme`, then evaluates `$` references and rules into `Theme` (`Record<string, Style>`).
- `emit(theme, options)` — Formats a resolved `Theme` into CSS (reset, custom properties, utility classes, and optional extra `css`).
- `rulable(config?, options?)` — Shortcut from `Config` directly to CSS.

## Goals

- **Coherent by rule.** A modern CSS reset, composable rules, and standard CSS output give every project a solid foundation without imposing a fixed token schema.
- **Expressive by theme.** Every theme owns its own anchors and rules, shaping color, space, and rhythm to convey a distinct mood.
- **Limitless by design.** Every default - from anchors to rule parameters - can be configured or overridden, with safe fallbacks that keep the system resilient.

## Config & Themes

```text
{
  <theme>: {
    <name-1>: {
      <name-2>: <value> | <$ref> | <rule>
    }
  }
}
```

- **Theme inheritance**: Non-default themes automatically inherit missing entries from `defaultTheme` (default `'light'`) before resolving `$` references and rules.
- **Theme selectors**:
  - Every theme is emitted on `:root[data-theme='<theme>']`.
  - `defaultTheme` is also emitted on `:root`.
  - `dark` is also emitted on `@media (prefers-color-scheme: dark)` for `:root:not([data-theme])`.
- **Options (`RulableOptions`)**: `reset` (default `true`), `defaultTheme` (default `'light'`), `snap` (e.g. `['1px']`), and `css` (extra raw CSS appended to output).

## Anchors

**Specific Anchors**

An anchor can be a literal value provided directly (e.g. `#ffffff`, `0.25rem`, `16`).

**Dynamic Anchors**

An anchor can reference another value dynamically using `$`:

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
| `utility(spec, target, role?)`     | Attaches utility class metadata to a token or group.       |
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
| `gradient(stops, options?)`        | Generates a linear, radial, or conic gradient.             |
| `leading(size, options?)`          | Computes leading inversely from size or scale.             |
| `tracking(size, options?)`         | Computes tracking logarithmically from size/scale.         |
| `svg(content)`                     | Encodes SVG markup as a CSS data URI.                      |
| `svgText(text, color, opts?, bg?)` | Generates a single-line glyph SVG data URI.                |

## Utilities

Use `utility(spec, target, role?)` to emit utility classes from `defaultTheme` tokens (`role` can be `'both'`, `'token'`, or `'utility'`):

```ts
color: {
  primary: utility('color', '#0f766e'),
},
spacing: utility(
  { p: 'padding', px: ['padding-left', 'padding-right'] },
  ratio('0.5rem', 2, ['sm', 'md']),
),
```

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

- [Rulable v2 Architecture](https://github.com/haova/rulable/blob/master/docs/v2.md) - CSS-first pipeline (`parse`, `resolve`, `emit`, `Style`, `Value`).
- [Usage Guide](https://github.com/haova/rulable/blob/master/docs/usage.md) - Setup, options (`snap`, `reset`, `defaultTheme`), themes, and custom rules.
- [Rules Reference](https://github.com/haova/rulable/blob/master/docs/rules.md) - Full reference for all built-in rules (`dimension`, `shadow`, `gradient`, color, scale, list, SVG).
- [Color Specification](https://github.com/haova/rulable/blob/master/docs/color.md) - OKLCH contrast and surface/content lightness model.
- [Effect Specification](https://github.com/haova/rulable/blob/master/docs/effect.md) - 2.5D directional lighting model and shadow formulas.
- [Typography Specification](https://github.com/haova/rulable/blob/master/docs/typography.md) - 2D spatial spacing model for size, leading, and tracking.

## License

[MIT](https://github.com/haova/rulable/blob/master/LICENSE)
