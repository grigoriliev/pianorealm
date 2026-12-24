# Ivory rendering

## Purpose

Present bundled photographic or vector key artwork with shared SVG annotations and asynchronous preparation in a browser.

## Requirements

### Requirement: Supported artwork

`ivory` and `ivory-vector` SHALL use horizontal Top-down with native proportions for exactly A0–C8, C4–B4, C4–B5 or D♯4–F♯4 under default notation. The photographic skin uses PNG keytops and the vector variant uses SVG keytops with a shared raster backdrop. Both use a fitted Canvas with SVG annotations. The [distribution](../keyboard-distribution/spec.md) determines availability.

#### Scenario: Unsupported selection

- **GIVEN** a Minimal C3–C5 keyboard
- **WHEN** the caller selects Ivory alone
- **THEN** `RangeError` leaves the mount unchanged
- **AND** selecting Ivory together with C4–B4 succeeds in a full build

### Requirement: Readiness

`whenReady()` SHALL track the selected artwork request. Hits SHALL return `null` while loading. Completion SHALL respect the current selection and ignore superseded artwork. Failures reject readiness and switching away and back starts another request.

#### Scenario: Change during loading

- **GIVEN** C4–B4 Ivory is loading
- **WHEN** E4 is pressed before readiness resolves
- **THEN** the prepared drawing reflects the E4 selection

### Requirement: Stable note targets

[Point queries](../keyboard-layout/spec.md) SHALL use the selected skin’s resting artwork, give black keys priority and miss transparent gaps and out-of-range context keys. Motion SHALL respect disabled and reduced motion.

#### Scenario: Black endpoint

- **GIVEN** D♯4–F♯4 artwork is ready
- **WHEN** the host queries the same point inside the resting D♯ cap during key travel
- **THEN** the result remains 63 and adjacent context keys return `null`

### Requirement: Settled export

Both variants SHALL require browser Canvas for `renderToSVGAsync` and capture the requested notes and annotations before asynchronous preparation. The [static SVG](../static-svg/spec.md) SHALL embed a single settled PNG with SVG annotations.

#### Scenario: Offline snapshot

- **GIVEN** a valid Ivory Vector configuration with a label and held E4
- **WHEN** the caller starts export and then clears the input array
- **THEN** the result still shows the requested E4 state and label without external artwork
- **AND** the synchronous public `renderToSVG` call for this skin throws `TypeError`
