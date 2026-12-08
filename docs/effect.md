# Effect

## Light Source

In full 3D space, a light source is defined by its position, intensity, color, and size, and affects objects based on distance, surface angle, and material properties.

In 2.5D UX/UI space, lighting does not need that level of complexity. The system uses a **2.5D Directional Lighting** model with 3 core parameters:

- **Polar Coordinates (`angle`, `altitude`):** Define the light direction and shadow displacement (`offset`).
- **Diffusion (`diffusion`):** Represents the light source size, controlling penumbra softness (`blur`).

| Parameter   | Range       | Default | Meaning                                            |
| ----------- | ----------- | ------- | -------------------------------------------------- |
| `angle`     | `0°`–`360°` | `105°`  | Light angle (`90°`: top, `135°`: top-left)         |
| `altitude`  | `0°`–`90°`  | `45°`   | Light altitude (`90°`: overhead, `0°`: horizontal) |
| `diffusion` | `0`–`1`     | `0.5`   | Diffusion (`0`: hard, `1`: soft)                   |

For an element with `elevation`, the shadow is calculated as:

```text
offset  = elevation * cos(altitude)
offsetX = -offset * cos(angle)
offsetY = offset * sin(angle)
blur    = elevation * diffusion
```

- When `altitude = 90°` (`center`), `offset = 0`: the shadow radiates evenly around the element (for ambient shadow or glow).
- When `diffusion = 0`, `blur = 0`: produces a crisp hard shadow.
