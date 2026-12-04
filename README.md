# HaoVA Style

_A Configurable Styling Framework_

[Playground](https://style.haova.me)

## Goals

- **Standard by default.** Sensible, accessible defaults grounded in design rules, so a minimal configuration produces a coherent baseline.
- **Expressive by theme.** Every theme owns its own anchors and relationships, shaping color, space, and rhythm to convey a distinct mood.
- **Limitless by design.** Every default - from anchors to relationship parameters - can be configured or overridden, with safe fallbacks that keep the system resilient.

## Rules

```text
1. Rule:    value = relationship(anchor, parameter)
2. Config:  <name>: <relationship>(<...anchors>, <...parameters>)
3. Output:  --<path>-<name>: <computed value>;
```

| Component    | Role                                             |
| ------------ | ------------------------------------------------ |
| Anchor       | Base value for derivation                        |
| Parameter    | Controls how the value is derived                |
| Relationship | Rule that transforms an anchor with a parameter  |

**Dynamic Anchors**

An anchor can also reference another value dynamically using `$`:

- `$.<path>.<name>` - references a value within the current theme (e.g. `$.color.surface`).
- `$<theme>.<path>.<name>` - references a value from a specific theme (e.g. `$light.color.primary`).

## Relationships
