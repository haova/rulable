# Usage

## Pure CSS

Install `rulable`:

```bash
npm i -D rulable
```

Generate CSS variables and a modern reset with `rulable(tokens, options?)`:

```ts
import { inherit, ratio, rulable, shadow } from 'rulable';

const css = rulable(
  {
    light: {
      color: { surface: '#ffffff', ink: '#111111', primary: '#0f766e' },
      spacing: ratio('0.5rem', 1.5, ['sm', 'md', 'lg']),
      shadow: {
        md: shadow('8px', '$.color.ink', {
          angle: 'top-left',
          altitude: 0,
          diffusion: 0,
        }),
      },
    },
    dark: inherit('$light', {
      color: { surface: '#09090b', ink: '#f4f4f5', primary: '#2dd4bf' },
    }),
  },
  {
    reset: true,
    defaultTheme: 'light',
    snap: ['1px', '0.125rem'],
  },
);
```

Inject `css` into `<style>` or write it to a `.css` file.

### `RulableOptions`

| Option         | Type                | Default   | Description                                                             |
| -------------- | ------------------- | --------- | ----------------------------------------------------------------------- |
| `reset`        | `boolean`           | `true`    | Includes modern CSS reset rules before theme variables.                 |
| `defaultTheme` | `string`            | `'light'` | Theme emitted on `:root` and used as the default fallback.              |
| `snap`         | `readonly string[]` | —         | Rounds matching unit values at CSS output (e.g. `['1px', '0.125rem']`). |

---

## UnoCSS

Install `rulable` and `unocss`:

```bash
npm i -D rulable unocss
```

Configure `uno.config.ts`:

```ts
import { defineConfig } from 'unocss';
import { presetRulable } from 'rulable';

export default defineConfig({
  presets: [
    presetRulable(
      {
        light: {
          color: { surface: '#ffffff', primary: '#0f766e' },
          breakpoint: { tablet: '44rem', desktop: '64rem' },
        },
      },
      {
        reset: true,
        defaultTheme: 'light',
        snap: ['1px'],
        utilities: true,
        mediaVar: true,
      },
    ),
  ],
});
```

Import `'virtual:uno.css'` in your app entry.

### `PresetRulableOptions`

Extends `RulableOptions` with:

| Option      | Type      | Default | Description                                                          |
| ----------- | --------- | ------- | -------------------------------------------------------------------- |
| `utilities` | `boolean` | `true`  | Enables color utilities, `css-[...]`, and `<breakpoint>:*` variants. |
| `mediaVar`  | `boolean` | `true`  | Replaces `var(--...)` inside `@media (...)` preludes at build time.  |

---

## Themes & Switching

Every top-level key in the config object is treated as a theme and emitted as custom properties:

- **Default theme** (`defaultTheme`, default `'light'`): emitted on `:root` and `:root[data-theme='<defaultTheme>']`.
- **`dark` theme** (when present): also emitted on `@media (prefers-color-scheme: dark)` for `:root:not([data-theme])`.
- **Any theme**: emitted on `:root[data-theme='<theme>']`.

Switch themes at runtime with:

```ts
document.documentElement.dataset.theme = 'dark';
```

---

## Anchors & `$` References

Any token value can be a literal, a `$` reference, or a `Rule`:

| Reference                    | Scope                                                         |
| ---------------------------- | ------------------------------------------------------------- |
| `$.<name-1>.<name-2>`        | Resolves within the current theme (e.g. `$.color.surface`).   |
| `$<theme>.<name-1>.<name-2>` | Resolves from a specific theme (e.g. `$light.color.primary`). |

- References resolve to **computed values** once in dependency order (circular references throw).
- Nested objects and arrays inside a rule's arguments or `children` are resolved before the rule's `resolve` function runs.
- Note for `inherit('$light', overrides)`: `inherit` merges the already-resolved `$light` object with `overrides`. Any rule in `dark` that needs to re-compute against an overridden `dark` token (such as `shadow` or `svgText` referencing `$.color.ink`) should be re-declared in `overrides`.

---

## Unit Snapping (`snap`)

`snap` rounds unit values when formatting CSS variables, without affecting intermediate rule calculations:

```ts
rulable(tokens, { snap: ['1px', '0.125rem'] });
```

- Each entry specifies a target unit and step size (e.g. `'1px'`, `'0.5px'`, `'0.125rem'`).
- Applies to standalone values (`0.875rem`, `2.8284px`) and space/comma-separated CSS values (`box-shadow: 5.6569px 5.6569px 0 #111` $\rightarrow$ `6px 6px 0 #111`).
- Skips `url(...)` values (such as SVG data URIs).

---

## Utilities & `@media` Variables

When `utilities: true` in `presetRulable`:

- **Color utilities** (generated from `<defaultTheme>.color`): `bg-<name>`, `text-<name>`, `border-<name>`, `outline-<name>`.
- **Arbitrary CSS**: `css-[<prop>:<value>]` (underscores become spaces, declarations separated by `;`, e.g. `css-[display:flex;gap:var(--spacing-sm)]`).
- **Responsive variants** (generated from `<defaultTheme>.breakpoint`): `<breakpoint>:<utility>` compiles to `@media (min-width: <value>) { ... }`.

When `mediaVar: true`, CSS files containing `@media (... var(--breakpoint-...) ...)` have `var(--...)` replaced with the resolved default-theme value at build time.

---

## Custom Rules

A rule is an object with `args`, optional `children`, and `resolve(...args, children?)`:

```ts
import type { Rule, StyleValue } from 'rulable';

function resolveClamp(min: string, max: string, vw: string) {
  return `clamp(${min}, ${vw}, ${max})`;
}

export function fluid(
  min: StyleValue<string>,
  max: StyleValue<string>,
  vw: StyleValue<string> = '5vw',
): Rule<string, [string, string, string]> {
  return {
    args: [min, max, vw],
    resolve: resolveClamp,
  };
}
```
