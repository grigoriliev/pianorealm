# Keyboard appearance and annotations

## Purpose

Style a keyboard and communicate note information consistently in mounted diagrams and [static SVG](../static-svg/spec.md).

## Requirements

### Requirement: Skin selection

The keyboard SHALL default to Minimal and support Classic, Realistic, Modern, Neon, Dark, High Contrast and the available [Ivory variants](../ivory-rendering/spec.md). `registerSkin` SHALL copy validated appearance tokens for one instance without selecting them. Duplicate and built-in names are reserved.

#### Scenario: Local skin

- **GIVEN** two mounted keyboards
- **WHEN** one registers and selects studio
- **THEN** the second cannot select studio without registering it and a duplicate registration on the first throws `TypeError`

### Requirement: Paint and motion

For SVG key paints, explicit instance overrides SHALL survive skin switches and take precedence over skin defaults. Within one level, `pressedWhite` or `pressedBlack` takes precedence over `pressed`. Mounted animation SHALL respect disabled motion, zero duration and reduced motion without delaying logical selection.

#### Scenario: Reset a color

- **GIVEN** a Minimal keyboard has shared red and white-key-specific green pressed colors with motion disabled
- **WHEN** C4 and C♯4 are pressed
- **THEN** C4 turns green and C♯4 turns red immediately
- **AND** resetting `pressedWhite` to `undefined` makes both red

### Requirement: Labels and selection cues

Labels SHALL support none, note, MIDI and octave modes with per-note custom text taking priority. Highlights override C emphasis strips. SVG keys SHALL support pressed fill, a shape indicator or both without changing the selection.

#### Scenario: Non-color cue

- **GIVEN** a highlighted C4 has a custom label Do and note labels are enabled
- **WHEN** indicator-only mode is selected with a square marker and C4 is pressed
- **THEN** the square appears with the normal key fill, the highlight and Do

### Requirement: Bounded annotations

`setKeyOverlays` SHALL replace the whole map of circle, text, number or badge arrays. Items paint in array order within each note and clip to the key face. Assignments survive leaving the visible range. Text SHALL remain literal. Raw elements, paint URLs and invalid XML characters SHALL be rejected.

#### Scenario: Layering

- **GIVEN** a circle followed by a badge on C4
- **WHEN** the key leaves and re-enters the range
- **THEN** the badge still paints above the circle
- **AND** passing an empty map clears both

#### Scenario: Invalid annotation

- **GIVEN** a valid overlay map
- **WHEN** a replacement contains 17 items for one key, text longer than 64 Unicode code points or duplicate MIDI identities under different spellings
- **THEN** the replacement fails with `RangeError` and the previous map remains

### Requirement: Accessible image

The drawing SHALL expose one image named by orientation and range by default, support a custom label and literal description, and hide decorative output from assistive technology.

#### Scenario: Decorative diagram

- **GIVEN** a host supplies the equivalent description separately
- **WHEN** `accessibility.decorative` is true
- **THEN** the drawing remains visible with no accessible image exposed
