# 0009 — Ship Ivory as a built-in skin

**Status** — Accepted

## Context

The maintainer chose a bundled Ivory skin. The local study already uses one Canvas composite for live motion, photographed hit masks and the shared SVG scene for annotations and export. Its 19 Top-down PNGs occupy 12,046,538 bytes (11.49 MiB). Encoding those files as base64 would take 16,062,080 bytes before JavaScript and transport compression. The current distribution has one ESM artifact and two single-file classic-script artifacts. [Study presentation](0006-ivory-top-down-presentation.md) · [Distribution build](../../vite.config.ts)

The maintainer confirmed that they generated the supplied `piano_full/reference.png` with AI and selected its neutral Top-down derivatives for the package. Pianorealm supplies the renderer. The source raster and Front perspective assets stay with the local reference fixture. [Bundled artwork provenance](../../src/ivory/ASSETS.md)

## Decision

- Select Ivory with `skin: 'ivory'` and in the playground Skin menu. Start loading when a mounted instance selects it. `whenReady()` settles for the current request. SVG keys are visible until the Canvas is ready. Loading failure rejects readiness, and switching away and back starts a new request. Stale artwork releases its resources. [Artwork compositor](../../src/ivory/artwork.ts) · [Mounted API](../../src/public/PianoKeyboard.ts)
- Support horizontal Top-down at A0–C8, C4–B4, C4–B5 and D♯4–F♯4. Reject unsupported view, orientation and range combinations before changing the mount. Use native Ivory key proportions and fit the Canvas to the requested viewport. Preserve note state and SVG annotations across skin changes. Ivory extends A-09 with its photographed resting map and returns a miss while loading. Applications own input listeners. [Hit testing](0002-layout-sizing-and-hit-testing.md) · [Photographed hit masks](0007-ivory-photographed-hit-testing.md)
- Expose browser-side `PianoKeyboard.renderToSVGAsync()` for Ivory. Capture the configuration and notes before asynchronous preparation, then embed a single settled PNG and the shared annotations through the synchronous serializer. Vector skins retain the synchronous `PianoKeyboard.renderToSVG()` entry point. The resulting SVG is self-contained. [Export ADR](0008-ivory-on-demand-offline-svg.md) · [Safe SVG contract](0003-scene-safe-svg-and-identifiers.md)
- Ship the PNGs alongside the ESM bundle and fetch them on first use. Embed the same data in both classic scripts so they can load Ivory from a single local script offline. Give classic scripts their own asset URL module so their initialization is independent of browser asset URLs. [Distribution build](../../vite.config.ts)

The hit adapter uses measured Canvas fit for uniform axis-aligned layouts and inverts the SVG screen transform for other affine host transforms. This preserves the photographed pixel boundaries at fractional fits and the public coordinate contract for transformed hosts. Vite development consumers exclude the installed package from dependency prebundling to retain its relative PNG URLs. [Hit adapter](../../src/svg/mount.ts) · [Consumer setup](../../README.md#ivory)

### SVG motion variant

- Ship the nine SVG motion templates as `ivory-vector`. Rasterize each pose at key size during artwork preparation and reuse the Ivory compositor, readiness lifecycle, supported ranges, and async SVG snapshot export. Compute hits from the selected skin’s resting pose. The static octave backdrop and cavities still use the supplied PNGs.
- Keep both skins in the standard ESM and classic builds. Ship `pianorealm-keyboard.ivory-vector.umd.min.js` as a single-file alternative that omits the PNG motion atlases. It rejects selection of `ivory` during option validation and retains the other built-in skins. Classic scripts share the same namespace and installation policy, so a page loads one edition. [Usage](../../README.md#ivory-offline-builds)

## Alternatives

- A playground-only selector gives access to the same visuals using the existing file picker. It leaves applications responsible for accessing the artwork and does not provide the selected built-in distribution.
- A caller-supplied asset pack keeps artwork out of the core distribution. It gives applications a separate asset provisioning step.
- Inlining all the PNGs in every artifact gives the simplest offline setup. It adds about 15.32 MiB of base64 payload to each artifact and makes all consumers download those bytes.

## Packaging experiment

A temporary Vite library build resolved all 19 runtime filenames to their original bytes in both formats. The ESM test used relative output URLs and emitted 1,734 bytes of JavaScript plus 17 distinct PNGs totaling 12,043,786 bytes. The single-file classic-script test emitted 16,063,215 bytes of JavaScript with all PNG data embedded. These figures are for the asset lookup module. [Integrated build and verification](../../PROJECT_STATE.md#bundled-ivory)

## Verification

Use Chrome and Firefox at DPR 1 and 2 to compare press, release, held-chord switching, labels and overlays, and photographed hits at partial-range endpoints and the full-range B–C seams. Reopen a settled annotated SVG offline. Check retries and cleanup during artwork loading, run the package and distribution suites, and measure the first selection and steady-state dense and staggered motion. [Current parity fixtures](../IVORY_IMPLEMENTATION_HISTORY.md#verification-and-current-scope)
