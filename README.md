# HaoVA Style

_A Configurable Styling Framework_

[Showcase](https://style.haova.me/showcase/)

## Examples

- [Minimalism](https://style.haova.me/minimalism/) - Personal page with theme-adapted typography, spacing, and layout.
- [Brutalism](https://style.haova.me/brutalism/) - Industrial fashion landing page with exposed grid borders and marquee.
- [Maximalism](https://style.haova.me/maximalism/) - Flower shop with layered colors, mixed typefaces, and patterns.

## Goals

- **Coherent by rule.** A modern CSS reset, composable relationships, and standard CSS output give every project a solid foundation without imposing a fixed token schema.
- **Expressive by theme.** Every theme owns its own anchors and relationships, shaping color, space, and rhythm to convey a distinct mood.
- **Limitless by design.** Every default - from anchors to relationship parameters - can be configured or overridden, with safe fallbacks that keep the system resilient.

## Config

```text
{
  <theme>: {
    <name-1>: {
      <name-2>: <value> | <$ref> | <relationship>
    }
  }
}
```

**Specific `<theme>`**

Every theme is emitted on `:root[data-theme='<theme>']`.

- `light` - default theme, also emitted on `:root`.
- `dark` - also emitted on `@media (prefers-color-scheme: dark)` for `:root:not([data-theme])`.

**Specific `<name-1>`**

- `breakpoint` - resolved at build time from the default theme inside `@media (...)`.

## Rules

```text
1. Rule:    value = relationship(anchor, parameter)
2. Config:  <name>: <relationship>(<...anchors>, <...parameters>)
3. Output:  --<name-path>: <computed value>;
```

| Component    | Role                                            |
| ------------ | ----------------------------------------------- |
| Anchor       | Base value for derivation                       |
| Parameter    | Controls how the value is derived               |
| Relationship | Rule that transforms an anchor with a parameter |

## Anchors

**Specific Anchors**

An anchor can be a literal value provided directly (e.g. `#ffffff`, `0.25rem`, `16`).

**Dynamic Anchors**

An anchor can also reference another value dynamically using `$`:

- `$.<name-1>.<name-2>` - references a value within the current theme (e.g. `$.color.surface`).
- `$<theme>.<name-1>.<name-2>` - references a value from a specific theme (e.g. `$light.color.primary`).

A `$` reference resolves to the target's computed value (not its rule), evaluated once in dependency order.

## Relationships

**Built-in Relationships**

- `direct(value)` - uses a literal value directly without transformation.
- `ref(target)` - resolves to the value of another `$` reference target.
- `inherit(target, children)` - inherits a base object and deep-merges child overrides.
- `scale(anchor, step, steps)` - generates a linear scale array (count) or object (named step keys).
- `ratio(anchor, factor, steps)` - generates a geometric scale array (count) or object (named step keys).
- `color(anchor, format)` - converts a color string or color object to `oklch` (default), `hex`, `rgb`, or `rgba`.
- `surface(primary, mode, format)` - derives a light or dark surface color from a primary anchor.
- `content(primary, mode, format)` - derives a light or dark content color from a primary anchor.
- `mix(from, to, amount, format)` - mixes two colors in OKLab by a ratio between `0` and `1`.
- `contrast(background, first, second)` - picks whichever candidate has higher contrast against `background`.
- `subtle(primary, surface, content, amount, format)` - shifts `primary` lightly toward `surface` along the `surface`-`content` lightness span.
- `strong(primary, surface, content, amount, format)` - shifts `primary` lightly toward `content` along the `surface`-`content` lightness span.

**Custom Relationships**

A relationship is an object with `args`, optional `children`, and `resolve(...args, children?)`. Any `$` references or nested relationships inside `args` and `children` are resolved before `resolve` runs:

```ts
function resolveRelation(anchor, param, children) {
  /* ... */
}

function relation(anchor, param, children) {
  return {
    args: [anchor, param],
    children,
    resolve: resolveRelation,
  };
}
```

## Usage

`@haova/style` is published on GitHub Packages. Add `.npmrc` with a GitHub token that has `read:packages` scope, then install:

```ini
@haova:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

```bash
npm i -D @haova/style unocss
```

Configure `uno.config.ts` (and import `'virtual:uno.css'` in your app entry):

```ts
import { defineConfig } from 'unocss';
import { inherit, presetHaoVA, ratio, scale } from '@haova/style';

export default defineConfig({
  presets: [
    presetHaoVA({
      light: {
        color: {
          surface: '#ffffff',
          primary: '#0f766e',
          accent: '$.color.primary',
        },
        spacing: ratio('0.25rem', 2, ['sm', 'md', 'lg']),
        type: scale('1rem', 0.25, ['body', 'title']),
        breakpoint: { mobile: '40rem' },
      },
      dark: inherit('$light', {
        color: {
          surface: '#09090b',
          primary: '#2dd4bf',
        },
      }),
    }),
  ],
});
```

Generated CSS variables (`light` is emitted on `:root`, `dark` on `@media (prefers-color-scheme: dark)` and `:root[data-theme='dark']`):

```css
:root {
  --color-surface: #ffffff;
  --color-primary: #0f766e;
  --color-accent: #0f766e;
  --spacing-sm: 0.25rem;
  --spacing-md: 0.5rem;
  --spacing-lg: 1rem;
  --type-body: 1rem;
  --type-title: 1.25rem;
  --breakpoint-mobile: 40rem;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme]) {
    --color-surface: #09090b;
    --color-primary: #2dd4bf;
    ...
  }
}

:root[data-theme='dark'] {
  ...
}
```

Use variables in standard CSS (`var(--...)` inside `@media (...)` is resolved at build time), and switch themes via `data-theme`:

```css
body {
  background: var(--color-surface);
  color: var(--color-primary);
}

@media (min-width: var(--breakpoint-mobile)) {
  body {
    font-size: var(--type-title);
  }
}
```

```ts
document.documentElement.dataset.theme = 'dark'; // remove to follow system preference
```
