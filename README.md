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

| Component    | Role                                             |
| ------------ | ------------------------------------------------ |
| Anchor       | Base value for derivation                        |
| Parameter    | Controls how the value is derived                |
| Relationship | Rule that transforms an anchor with a parameter  |

## Anchors

**Specific Anchors**

An anchor can be a literal value provided directly (e.g. `#ffffff`, `0.25rem`, `16`).

**Dynamic Anchors**

An anchor can also reference another value dynamically using `$`:

- `$.<name-1>.<name-2>` - references a value within the current theme (e.g. `$.color.surface`).
- `$<theme>.<name-1>.<name-2>` - references a value from a specific theme (e.g. `$light.color.primary`).

## Relationships

| Relationship | Signature                   | Description                                                            |
| ------------ | --------------------------- | ---------------------------------------------------------------------- |
| `direct`     | `direct(value)`             | Uses a literal value directly without transformation.                  |
| `ref`        | `ref(target)`               | Resolves to the value of another `$` reference target.                 |
| `inherit`    | `inherit(target, children)` | Inherits a base object and deep-merges child overrides.                |
| `scale`      | `scale(anchor, step, steps)`  | Generates a linear scale array (count) or object (named step keys).       |
| `ratio`      | `ratio(anchor, factor, steps)`| Generates a geometric scale array (count) or object (named step keys).    |

