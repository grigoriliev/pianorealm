# Note identity

## Purpose

Provide DOM-independent pitch conversion for keyboard ranges, selections and annotations through the `@pianorealm/keyboard` root.

## Requirements

### Requirement: Normalize pitch inputs

`normalizeNote` SHALL accept MIDI integers 0–127 and trimmed scientific names with a case-insensitive ASCII A–G, optional single #, b, ♯ or ♭, and a decimal octave with optional minus. Accidentals apply before range validation.

#### Scenario: Crossing octaves

- **GIVEN** default notation
- **WHEN** C4, B#3 and 60 are normalized
- **THEN** all three yield MIDI 60 and C♭4 yields 59

#### Scenario: Invalid pitch

- **WHEN** a caller passes the string "60" or C##4
- **THEN** normalization throws `TypeError`, while numeric 60.5, 128 and the name C♭-1 each cause `RangeError`

### Requirement: Format and classify notes

`formatNote` SHALL default to ASCII sharp spelling and accept flat preference. A safe integer `octaveOffset` SHALL shift displayed octaves and invert on parsing without changing numeric input. `classifyNote` SHALL return white for naturals and black for the remaining pitch classes.

#### Scenario: Round trip

- **GIVEN** flat preference and offset 1
- **WHEN** MIDI 61 is formatted
- **THEN** the result is Db5, which normalizes to 61 with that offset
- **AND** `classifyNote`(61) returns "black" and `classifyNote`(60) returns "white"
