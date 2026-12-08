# Typography

Readability is the baseline requirement of typography; stylistic expression comes after. Contrast is already handled in [color.md](./color.md), so typography focuses on **2D spatial spacing** across two axes - horizontal (**X**: `tracking`, `measure`) and vertical (**Y**: `leading`) - allowing each theme to tune proportions within readable bounds.

## Size, Leading & Tracking

```text
leading(s)  = L_min + (L_0 - L_min) * (s_0 / s)
tracking(s) = t_0 - k * ln(s / s_0)
```

- `s`: target size (from `scale` or `ratio`); smaller sizes get looser `leading` and wider `tracking`, while larger sizes converge toward `L_min` and tighten `tracking` without collapsing.
- `s_0`, `L_0`, `t_0`: body anchor size (typically `1rem`), `line-height` (`1.4`–`1.8`), and `letter-spacing` (`-0.01em`–`+0.06em`, shifted positive for `UPPERCASE` or dark mode).
- `L_min`: display `line-height` floor (`1.0`–`1.25`) to prevent line/diacritic overlap; raise it proportionally when `t_0` is strongly positive.
- `k`: logarithmic tightening rate (`0.01em`–`0.03em`) as `s` increases.

## References

- **Dynamic Metrics / Optical Sizing** (Rasmus Andersson / Inter): Non-linear scaling that loosens `leading` and `tracking` at small sizes to prevent crowding and tightens them as `size` increases.
- **Pattern Glare** (Arnold Wilkins et al.): Repetitive text lines act as striped gratings (~3 cycles/degree) that trigger visual stress unless buffered by sufficient `leading`.
- **Gestalt Principle of Proximity**: Ensures vertical line separation stays larger than horizontal spacing so readers track lines horizontally rather than columns.
- **Polarity & Halation** (HCI / Digital Typography): Bright text bleeding into dark backgrounds raises perceived density, requiring looser `L_0` and `t_0` in dark mode.
