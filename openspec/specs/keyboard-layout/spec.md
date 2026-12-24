# Keyboard layout and point queries

## Purpose

Place keys for both output paths and let applications query mounted geometry without inspecting SVG. Ranges use [note identity](../note-identity/spec.md).

## Requirements

### Requirement: Inclusive geometry

The keyboard SHALL default to a horizontal Top-down view of MIDI 21–108. Ranges include both endpoints. Standard geometry SHALL place consecutive whites side by side, center blacks over seams and retain complete endpoint keys and full white depth. Vertical placement puts lower pitches at the bottom. [Ivory](../ivory-rendering/spec.md) uses its own proportions and restricted layouts.

#### Scenario: Partial octave

- **GIVEN** default white 20 × 100 and black 12 × 60 dimensions
- **WHEN** C♯4–D♯4 is displayed
- **THEN** the intrinsic size is 32 × 100 horizontally and 100 × 32 vertically

#### Scenario: Single black key

- **WHEN** F♯4 is both endpoints on a default keyboard
- **THEN** the horizontal extent is 12 × 100 with one visible key

### Requirement: Viewport fitting

The keyboard SHALL center and uniformly scale the drawing to fit. Fixed sizing uses oriented intrinsic extents for omitted axes. Mounted container sizing defaults to the host content box and recovers from disconnected or zero-sized hosts through observation when available or explicit `resize()`.

#### Scenario: Recover a hidden host

- **GIVEN** a container keyboard spanning C♯4–D♯4 has no active viewport
- **WHEN** its host becomes 100 × 100 CSS pixels and `resize()` runs
- **THEN** the horizontal drawing has 34 pixels of blank space on each side

### Requirement: View selection

Front perspective SHALL project horizontal Realistic keys in both outputs. Other combinations with `front-perspective` SHALL fail with `RangeError`.

#### Scenario: Switch views

- **GIVEN** a horizontal Realistic front view
- **WHEN** the caller requests vertical orientation alone
- **THEN** the change fails without altering the view
- **AND** a single patch with vertical orientation and top-down view succeeds

### Requirement: Client point lookup

`getNoteAtPoint` SHALL map viewport CSS pixels through the current fit, screen transform and any front projection to MIDI or `null`. Standard logical rectangles include top and left edges, exclude bottom and right edges and give black keys priority. Decorations do not intercept hits. Ivory uses resting artwork.

#### Scenario: Overlap

- **GIVEN** a default C4–D4 keyboard at intrinsic size with origin at client (0,0)
- **WHEN** the caller queries (20,30) and (20,60)
- **THEN** the first returns 61 and the second returns 62

#### Scenario: Unavailable or invalid points

- **WHEN** a finite point lies in letterboxing or the screen transform is singular
- **THEN** the query returns `null`
- **AND** a nonnumeric coordinate throws `TypeError` and a nonfinite number throws `RangeError`
