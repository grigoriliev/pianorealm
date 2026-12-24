# Standalone SVG diagrams

## Purpose

Export a settled keyboard diagram for scriptless embedding, using the same layout, visual selection and appearance as a mounted keyboard.

## Requirements

### Requirement: DOM-free rendering

`PianoKeyboard.renderToSVG` SHALL return self-contained SVG without DOM globals for non-Ivory built-ins. The output SHALL include dimensions, `viewBox`, namespace, local definitions and [accessibility settings](../keyboard-appearance/spec.md). Only visible selected notes appear. [Ivory export](../ivory-rendering/spec.md) uses the asynchronous browser API.

#### Scenario: Default diagram

- **WHEN** `renderToSVG()` runs in Node
- **THEN** the result shows a horizontal Minimal keyboard from A0 through C8 without scripts or external styles

#### Scenario: Settled parity

- **GIVEN** a horizontal Realistic Front perspective keyboard spanning C4–D4
- **WHEN** a diagram is generated with the same options and pressedKeys [60, 67]
- **THEN** the C4 face matches the settled mounted press and G4 is absent

### Requirement: Fixed sizing

Static rendering SHALL use [fixed sizing](../keyboard-layout/spec.md) without a host measurement and reject animation options or container sizing.

#### Scenario: One specified axis

- **WHEN** a vertical single F♯4 diagram uses default key dimensions with only width set to 200
- **THEN** the viewport is 200 × 12

### Requirement: Local identifiers

Default prefixes SHALL isolate definitions within a loaded library copy. Explicit `idPrefix` SHALL start with an ASCII letter followed by up to 63 ASCII letters, digits, underscores or hyphens. Synchronous output with the same normalized options and explicit prefix SHALL be byte reproducible.

#### Scenario: Inline diagrams

- **GIVEN** a Classic diagram with a description
- **WHEN** the caller renders twice with prefix chart1 and once with chart2
- **THEN** the first two strings match and the third uses distinct local references
