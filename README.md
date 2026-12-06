# HaoVA Style

_A Configurable Styling Framework_

[Playground](https://style.haova.me)

## Goals

- **Standard by default.** Sensible, accessible defaults grounded in design rules, so a minimal configuration produces a coherent baseline.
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

## Relationships

Một hàm relationship có cấu trúc như sau:

**hàm resolve**

```ts
function resolveRelation(args, children) {
  /* ... */
}

function relation(param, children) {
  return {
    args: [param],
    children,
    resolve: resolveRelation,
  };
}
```

| Relationship | Signature                      | Description                                                            |
| ------------ | ------------------------------ | ---------------------------------------------------------------------- |
| `direct`     | `direct(value)`                | Uses a literal value directly without transformation.                  |
| `ref`        | `ref(target)`                  | Resolves to the value of another `$` reference target.                 |
| `inherit`    | `inherit(target, children)`    | Inherits a base object and deep-merges child overrides.                |
| `scale`      | `scale(anchor, step, steps)`   | Generates a linear scale array (count) or object (named step keys).    |
| `ratio`      | `ratio(anchor, factor, steps)` | Generates a geometric scale array (count) or object (named step keys). |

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
