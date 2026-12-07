# Color

- Not every primary color works well on dark/light themes, so the system provides the `...` function to quickly get a primary color on a `surface` background.

## Contrast

Different standards (such as WCAG) calculate contrast in different ways and depend on multiple factors (such as APCA). For simplicity, the system uses OKLCH to stay compatible across most cases.

Contrast is calculated with the formula:

```
deltaL = | L1 - L2 |
```

With the WCAG-equivalent levels:

- `deltaL >= 0.4`: AA Large.
- `deltaL >= 0.5`: AA Normal/AAA Large.
- `deltaL >= 0.6`: AAA Normal.

## Surface & Content

Use L to determine colors on light/dark.

- The lighter color has `L = 1` (equivalent to #FFFFFF).
- The darker color has `L = 0.18` (equivalent to #121212).

| L       | light | dark |
| ------- | ----- | ---- |
| surface | 1     | 0.18 |
| content | 0.18  | 1    |
