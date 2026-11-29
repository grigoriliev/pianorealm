# 0007 — Resolve Ivory hits from the resting artwork

**Status** — Accepted for the local Ivory Top-down study

## Context

Logical key rectangles cover some photographed gaps and miss parts of the irregular cap edges. In the C4–B4 probe around E4 and F♯4, logical hit testing disagreed with Ivory at 6,403 of 13,308 sampled points. Partial ranges also need contextual white artwork beside a black endpoint, with playable note identity restricted to the selected range. [Photographed edge evidence](../../PROJECT_STATE.md#ivory-photographed-hit-edges) · [Layout and hit-test ADR](0002-layout-sizing-and-hit-testing.md)

## Decision

- Use the same native tile coordinates for the Canvas artwork, SVG annotation anchors and hit masks. Preserve MIDI identity when repeating the octave artwork. Apply Ivory’s notch repairs at range boundaries using the F template’s left half or the B template’s right half where the cap is absent. Include contextual tiles as artwork where required and assign hits only to playable keys. [Native ranges and tile bounds](../../src/scene/ivory-study.ts) · [Range composite](../../demo/ivory-artwork.ts)
- Build a note map from the resting atlas alpha at load time. A sample qualifies above alpha 80. Apply white masks before black masks so sufficiently opaque caps take precedence. Lookup uses the resting map throughout travel, including during resize and chord motion. Transparent gaps resolve to a miss.
- Use the existing viewport-CSS-pixel `getNoteAtPoint()` query. The private Ivory adapter maps those coordinates through the live Canvas bounds to the native map. The standard geometry path remains governed by A-09. The playground owns pointer handling and uses the result to change visual note state. [Public query](../../src/public/PianoKeyboard.ts) · [Canvas coordinate mapping](../../demo/ivory-display.ts) · [Playground controls](../../demo/ivory-octave.ts)

## Alternatives

Logical rectangles provide the ordinary keyboard and its other views with an inexpensive, deterministic geometry query. The sampled mismatch around the photo edges ruled them out for the local parity fixture. The resting mask follows the reference’s hit semantics through travel. Testing against the current painted frame would let those targets change during animation and would require updating or reading the painted surface.

## Consequences

The browser pays once to build a native-sized byte-per-pixel map for the range. The query then uses a coordinate conversion and a lookup. E4–F♯4 includes G4 as visual context. D♯4–F♯4 includes D4 and G4, and the full A0–C8 study retains the repaired end tiles and all eight gaps between octaves. The image-based behavior applies to the private study and requires its artwork. [Range expansion history](../IVORY_IMPLEMENTATION_HISTORY.md#photographed-hits-and-wider-ranges)

## Verification

Sweep key centers, cap edges, misses on context keys, both ends and the B–C gaps at DPR 1 and 2. Repeat through motion and after a held resize. Use real browser pointer clicks alongside point queries to verify that annotations and the Canvas layering leave the controls usable. [Hit and pointer fixture](../../tests/artifacts/ivory-octave-fixture.js) · [Chrome automation](../../tests/artifacts/chrome-ivory-octave.mjs)
