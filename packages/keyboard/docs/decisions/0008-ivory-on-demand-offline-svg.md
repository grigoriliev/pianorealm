# 0008 — Export one settled Ivory snapshot on demand

**Status** — Accepted for the local Ivory Top-down study

## Context

An Ivory export needs the selected keys’ settled surfaces, cavities, ordering and contact shadows even when the live image is mid-transition. The four-key proof prepared 16 settled combinations. Extending that approach to twelve and then 88 independent notes would grow preparation and storage with the number of possible selections. The package already has a synchronous, DOM-independent SVG serializer. [Scene and safe SVG ADR](0003-scene-safe-svg-and-identifiers.md) · [Four-key evidence](../../PROJECT_STATE.md#ivory-four-key-animation)

## Decision

- At download time capture the range, pressed notes and annotation options. Compose just the selected settled state at native resolution using the same artwork compositor as the live study. The live display has its own backing store, so composing the export leaves the displayed animation frame intact. Use Canvas `toBlob()` for asynchronous PNG encoding, then prepare an embedded data URL for the serializer. [Download handler](../../demo/ivory-octave.ts) · [Shared artwork compositor](../../demo/ivory-artwork.ts)
- Supply the PNG and its selected note identities through the private artwork association. Check the embedded PNG data-URL form and require its notes to match the scene’s selected animated notes. `PianoKeyboard.renderToSVG()` remains synchronous and DOM-independent. It writes the validated embedded image with the shared scene’s dimensions, identifiers, labels and overlays. The download is scriptless and opens offline. [Private snapshot input](../../src/scene/ivory-study.ts) · [Texture description](../../src/svg/ivory-texture.ts) · [Serializer](../../src/svg/serialize.ts)

## Alternatives

- The initial playground assembled its own browser-side SVG around the PNG. Using the shared scene brings the standard annotation, identifier and serialization rules to the export.
- Precomputing every settled chord worked as a small fixture to verify all four-key states. On-demand composition makes preparation independent of the number of chords the user could select.
- Synchronous `toDataURL()` supplied the same type of snapshot. At full range it blocked the click handler for roughly 136–272 ms in the initial benchmarks. Asynchronous encoding removed most of that blocking. Composing or encoding the texture inside `renderToSVG()` would introduce browser work into the serializer. [Encoding and serialization benchmarks](../IVORY_PERFORMANCE.md#1-full-range-composition-and-export)

## Consequences

Loading and playing require no export PNG encodes. Each download encodes one native PNG, so encoding time and SVG size still depend on the range, the selected notes and the browser encoder. The captured notes and annotations remain tied to the click while the live selection may continue to change. The input is a private study asset path under A-08. Production asset provisioning and redistribution need a separate decision. [Integration plan](../IVORY_INTEGRATION_PLAN.md)

## Verification

Reject missing or stale snapshots in the DOM-free tests. Verify the 16 four-key selections, representative wider chords, annotations and a dense export that completes after the live release. Reopen the file offline and compare the embedded native artwork using Ivory’s Canvas sampling. [Snapshot unit tests](../../tests/unit/ivory-study.test.ts) · [Browser export fixture](../../tests/artifacts/ivory-octave-fixture.js) · [Presentation ADR](0006-ivory-top-down-presentation.md)
