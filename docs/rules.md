# Rules

All built-in rules accept `$` references (`Ref`) or nested `Rule` values for their arguments.

---

## Base

### `direct(value)`

Returns a literal value unchanged.

```ts
direct('#0f766e'); // '#0f766e'
```

### `inherit(target, overrides?)`

Inherits a resolved object (usually another theme like `'$light'`) and deep-merges `overrides`.

```ts
dark: inherit('$light', {
  color: { surface: '#09090b' },
});
```

---

## Dimension, Scale & List

### `dimension(anchor, unitOrOptions?)`

Parses a number or length string into a `Dimension` instance (serializes via `toString()`).

- `unitOrOptions`: `string` (default unit for unitless inputs, e.g. `'px'`) or `{ unit?: string; snap?: number }`.

```ts
base: 8,
size: dimension('$.base', 'px')              // '8px'
snapped: dimension('2.8284px', { snap: 0.5 }) // '3px'
```

### `scale(anchor, step, steps)`

Generates a linear scale (`start + index * step`), preserving the anchor's unit.

- `steps`: `number` (returns an array) or `readonly string[]` (returns a named object, with each key also accessible via `$` refs).

```ts
scale('0.875rem', 0.125, ['sm', 'base', 'lg']);
// { sm: '0.875rem', base: '1rem', lg: '1.125rem' }
```

### `ratio(anchor, factor, steps)`

Generates a geometric scale (`start * factor ** index`), preserving the anchor's unit.

```ts
ratio('0.5rem', 1.5, ['xs', 'sm', 'md']);
// { xs: '0.5rem', sm: '0.75rem', md: '1.125rem' }
```

### `list(anchor, separator?)`

Serializes an array into a `List` joined by `separator` (default `', '`).

```ts
list(['Inter', 'system-ui', 'sans-serif']); // 'Inter, system-ui, sans-serif'
list(['8.5rem', 'minmax(0, 1fr)'], ' '); // '8.5rem minmax(0, 1fr)'
```

---

## Color

See [color.md](./color.md) for the OKLCH contrast and lightness specification.

Formats: `'oklch' | 'hex' | 'rgb' | 'rgba'`.
`WCAG_CONTRAST`: `{ AA_LARGE: 0.4, AA: 0.5, AAA: 0.6 }`.

| Rule                                        | Defaults                            | Description                                                                                                             |
| ------------------------------------------- | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `color(anchor, format?)`                    | `format = 'oklch'`                  | Converts a color to the target format.                                                                                  |
| `surface(theme?, format?, tint?)`           | `theme = 'light'`, `format = 'hex'` | Derives a `light` (`L=1`/`0.98`) or `dark` (`L=0.18`) surface.                                                          |
| `content(theme?, format?, tint?)`           | `theme = 'light'`, `format = 'hex'` | Derives a `light` (`L=0.18`) or `dark` (`L=1`/`0.98`) content color.                                                    |
| `colorMix(first, second, amount?, format?)` | `amount = 0.5`, `format = 'hex'`    | Mixes two colors in OKLCH (`amount` in `0`–`1`).                                                                        |
| `contrastColor(fg, bg, targetDeltaL, fmt?)` | `format = 'hex'`                    | Adjusts OKLCH lightness of `fg` to meet `targetDeltaL` vs `bg`.                                                         |
| `rotateHue(color, deg, format?)`            | `format = 'hex'`                    | Rotates OKLCH hue by `deg` within sRGB gamut.                                                                           |
| `opacity(color, alpha, format?)`            | `format = 'hex'`                    | Sets alpha (`0`–`1`) on a color.                                                                                        |
| `harmony(color, type, names?, format?)`     | `format = 'hex'`                    | Generates a palette (`'complementary'`, `'analogous'`, `'triadic'`, `'split-complementary'`, `'tetradic'`, `'square'`). |

---

## Effect

See [effect.md](./effect.md) for the 2.5D Directional Lighting model.

### `shadow(elevation, color?, light?, options?)`

Computes a CSS `box-shadow` string from `elevation` (any CSS length except `%`; numeric inputs default to `px`).

- `color`: `ColorValue` (default `'rgb(0 0 0 / 0.16)'`).
- `light`: `number` (angle), `LightPreset` (`'top' | 'top-left' | 'top-right' | 'center'`), `[angle, altitude]`, or `{ angle?, altitude?, diffusion? }` (defaults: `angle = 105`, `altitude = 45`, `diffusion = 0.5`).
- `options`: `{ spread?: number | string; inset?: boolean }`.

```ts
shadow('8px', '$.color.ink', { angle: 'top-left', altitude: 0, diffusion: 0 });
shadow('4px', '$.color.ink', 'top', { inset: true, spread: -1 });
```

### `gradient(stops, options?)`

Builds a CSS `linear-gradient`, `radial-gradient`, or `conic-gradient` string.

- `stops`: at least two entries. Each is a color, or `[color, position]` where `position` is a number (`0`–`1`, converted to `%`) or any CSS length/percentage string. Colors may be refs or nested rules.
- `options`: `{ type?, angle?, at?, shape?, space? }`.
  - `type`: `'linear'` (default), `'radial'`, or `'conic'`.
  - `angle`: number (degrees) or string. Linear direction (e.g. `135`, `'to right'`) or conic `from` angle. Ignored for radial.
  - `at`: center position for `radial` and `conic` (e.g. `'30% 30%'`).
  - `shape`: `'circle' | 'ellipse'` for `radial`.
  - `space`: interpolation color space, `'oklch'` (default), `'srgb'`, or `'none'` to omit the `in ...` clause.

```ts
gradient(['$.color.panel-hi', ['$.color.panel', 0.4], '$.color.panel-lo'], {
  angle: 180,
});
// 'linear-gradient(180deg in oklch, #f4f5f7, #d8dadd 40%, #aeb2b8)'

gradient(['$.color.bg', ['$.color.accent', 0.6]], {
  type: 'radial',
  shape: 'circle',
  at: '30% 30%',
});
```

---

## SVG

### `svg(content)`

Encodes raw SVG markup as a CSS `url("data:image/svg+xml,...")` value.

### `svgText(text, color, seed?, bg?)`

Generates a single-line glyph SVG data URI from `text` (`A–Z`, `a–z`, `0–9`, common symbols).

- `seed`: a deterministic numeric seed or a `Partial<LetterParams>` object (`waist`, `flatTop`, `bulge`, `gap`, `skew`, `roundness`, `strokeWidth`, `width`, `jitter`, `cap`, `join`, `letterSpacing`).
- `bg`: optional background color behind the strokes.

---

## Typography

See [typography.md](./typography.md) for the 2D spatial spacing specification.

### `leading(size, options?)`

Computes unitless `line-height` values inversely proportional to `size` (accepts a single size, array, or named map such as `$.type.size`).

- `options`: a body `line-height` number or `{ base?, min?, baseSize?, baseTracking? }` (defaults: `base = 1.6`, `min = 1.05`, `baseSize = '1rem'`).

```ts
leading('2rem');
leading('$.type.size', { base: 1.6, min: 1.15 });
```

### `tracking(size, options?)`

Computes `letter-spacing` values using a logarithmic curve relative to `baseSize` (accepts a single size, array, or named map).

- `options`: a base tracking value or `{ base?, slope?, baseSize? }` (defaults: `base = '0em'`, `slope = '0.018em'`, `baseSize = '1rem'`).

```ts
tracking('2rem');
tracking('$.type.size', { base: '0.01em', slope: '0.02em' });
```
