# Usage

Install `rulable`:

```bash
npm i -D rulable
```

## CSS-First + CLI

Write `@options` and `@theme` blocks directly in a CSS file:

```css
@options {
  reset: true;
  defaultTheme: light;
  snap: [1px, 0.125rem];
}

@theme light {
  color {
    surface: utility(background-color, #ffffff);
    ink: #111111;
    primary: #0f766e;
  }
  spacing: ratio(0.5rem, 1.5, [sm, md, lg]);
  shadow {
    md: shadow(8px, $.color.ink, {
      angle: top-left,
      altitude: 0,
      diffusion: 0,
    });
  }
}

@theme dark {
  color {
    surface: #09090b;
    ink: #f4f4f5;
    primary: #2dd4bf;
  }
}
```

Compile with the `rulable` CLI:

```bash
# Write generated CSS to a file
npx rulable -i tokens.css -o style.css

# Update the same file in place (injects between /* generated:start */ and /* generated:end */)
npx rulable -i style.css -o style.css

# Print to stdout
npx rulable -i tokens.css
```

## JavaScript / TypeScript API

Use `parse()`, `resolve()`, `emit()`, or `rulable()` directly in JS/TS:

```ts
import { parse, ratio, rulable, shadow, utility } from 'rulable';

// Option A: parse CSS source containing @theme / @options
const { config, options } = parse(cssSource);
const parsedCss = rulable(config, options);

// Option B: pass a Config object directly
const css = rulable(
  {
    light: {
      color: {
        surface: utility('background-color', '#ffffff'),
        ink: '#111111',
        primary: '#0f766e',
      },
      spacing: ratio('0.5rem', 1.5, ['sm', 'md', 'lg']),
      shadow: {
        md: shadow('8px', '$.color.ink', {
          angle: 'top-left',
          altitude: 0,
          diffusion: 0,
        }),
      },
    },
    dark: {
      color: { surface: '#09090b', ink: '#f4f4f5', primary: '#2dd4bf' },
    },
  },
  {
    reset: true,
    defaultTheme: 'light',
    snap: ['1px', '0.125rem'],
  },
);
```

If you need access to the resolved `Theme` (`Record<string, Style>`) before formatting CSS, call `resolve(config, options)` and then `emit(theme, options)`.

### `RulableOptions`

| Option         | Type                | Default   | Description                                                             |
| -------------- | ------------------- | --------- | ----------------------------------------------------------------------- |
| `reset`        | `boolean`           | `true`    | Includes modern CSS reset rules before theme variables.                 |
| `defaultTheme` | `string`            | `'light'` | Theme emitted on `:root` and used as the inheritance base/fallback.     |
| `snap`         | `readonly string[]` | —         | Rounds matching unit values at CSS output (e.g. `['1px', '0.125rem']`). |
| `css`          | `string`            | —         | Extra raw CSS appended after generated variables and utility classes.   |

---

## Themes & Switching

Every top-level key in `config` (or `@theme <name>`) is treated as a theme:

- **Inheritance**: Non-default themes automatically inherit missing entries from `defaultTheme` before `$` references and rules are evaluated. Any rule in `dark` that references `$.color.ink` (such as `shadow.md` above) is re-evaluated with `dark`'s overridden `color.ink`.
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

---

## Unit Snapping (`snap`)

`snap` rounds unit values when formatting CSS variables and utility classes, without affecting intermediate rule calculations:

```ts
rulable(tokens, { snap: ['1px', '0.125rem'] });
```

- Each entry specifies a target unit and step size (e.g. `'1px'`, `'0.5px'`, `'0.125rem'`).
- Applies to `Dimension` values (`0.875rem`, `2.8284px`) and space/comma-separated CSS values (`box-shadow: 5.6569px 5.6569px 0 #111` $\rightarrow$ `6px 6px 0 #111`).
- Skips `url(...)` values (such as SVG data URIs).

---

## Utilities (`utility`)

Use `utility(spec, target, role?)` to emit utility classes from `defaultTheme` tokens:

```ts
color: {
  primary: utility('color', '#0f766e'),
},
spacing: utility(
  { p: 'padding', px: ['padding-left', 'padding-right'] },
  ratio('0.5rem', 2, ['sm', 'md']),
),
gap: utility({ gap: 'gap' }, '1rem', 'utility'),
```

- **`spec`**: A CSS property string, an array of CSS properties, or a `{ prefix: prop | props[] }` map.
  - String / array spec emits `.<name-path>` (with `.` replaced by `-`, e.g. `.color-primary`).
  - Object spec emits `.<prefix>-<subpath>` (or `.<prefix>` when there is no subpath, e.g. `.p-sm`, `.px-md`, `.gap`).
- **`role`** (default `'both'`):
  - `'both'` — emits both the CSS variable (`--...`) and the utility class referencing `var(--...)`.
  - `'utility'` — emits only the utility class with the resolved value directly (no CSS variable).
  - `'token'` — emits only the CSS variable.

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
