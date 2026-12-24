# Visual selection and configuration

## Purpose

Maintain the display state of a mounted `PianoKeyboard` independently of host input, MIDI transport and sound.

## Requirements

### Requirement: Visual note set

The keyboard SHALL start with no pressed notes. `pressKey` adds, `releaseKey` removes, `clearPressedKeys` empties and `setPressedKeys` replaces the set using an array of [note inputs](../note-identity/spec.md). Repeated selections SHALL be idempotent. These operations SHALL affect visualization only, without sending MIDI or playing sound. `getPressedKeys` returns a fresh ascending MIDI array.

#### Scenario: Hidden held notes

- **GIVEN** the visible range is C4–F4
- **WHEN** the caller sets ["G4", "B#3", 60, 64]
- **THEN** the snapshot is [60, 64, 67] and only C4 and E4 appear pressed
- **AND** extending the range to G4 reveals its pressed state without another press

#### Scenario: Atomic replacement

- **GIVEN** C4 is pressed
- **WHEN** the caller attempts to replace the set with [62, 128]
- **THEN** `RangeError` leaves both the selection and drawing unchanged

### Requirement: Configuration patches

`setOptions` SHALL validate the complete patch before committing. Declared nested option groups merge by field. Ranges and supplied note maps replace whole values. Omission retains a value and explicit `undefined` resets an optional field. New names use the patched notation. Existing notes retain their MIDI identities across valid layout, notation, skin and size changes.

#### Scenario: New notation

- **GIVEN** MIDI 60 is held
- **WHEN** one patch sets `octaveOffset` to 1 and the range to C5–D5
- **THEN** the visible endpoints become 60 and 62 and the first note remains pressed

#### Scenario: Rejected patch

- **GIVEN** an existing selection and drawing
- **WHEN** a skin change is combined with reversed endpoints or a black width equal to white width
- **THEN** `RangeError` leaves the skin, range and selection intact
- **AND** unknown configuration fields such as a replacement container cause `TypeError`
