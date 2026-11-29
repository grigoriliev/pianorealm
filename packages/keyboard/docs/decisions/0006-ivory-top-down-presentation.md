# 0006 — Present the Ivory study with a native Canvas composite

**Status** — Accepted for the local Ivory Top-down study

## Context

The study began with E4 and F♯4 in C4–B4. Ivory uses photographed keys, exposed cavities, and white-key contact shadows that change with neighboring black-cap depth. The native raster could match while the same image painted differently on screen at a fractional fit. The public Realistic skin and Front perspective view have their own SVG appearance and presentation contracts. [Shared-scene rules](0003-scene-safe-svg-and-identifiers.md) · [Front perspective ADR](0005-front-perspective-view.md) · [Fitted display evidence](../../PROJECT_STATE.md#ivory-fitted-display-parity)

## Decision

- Keep visual note state, annotations and the settled export description in the existing keyboard scene. A package-private association attaches the local artwork to an options object. The study activates for matching horizontal Top-down Realistic ranges and native proportions. The playground loads the artwork from the selected local folder and owns its controls. [Ivory scene association](../../src/scene/ivory-study.ts) · [Scene selection](../../src/scene/build-scene.ts) · [Playground](../../demo/ivory-octave.ts)
- Draw the resting artwork, moving cavities, moving white faces with relative-depth shadows, and moving black caps into one native integer-coordinate composite in that order. Present that composite through one fitted Canvas draw. Follow Ivory’s fitting arithmetic and backing-store rounding before the browser paints the Canvas at its CSS size. Keep SVG labels, indicators and overlays above the Canvas. [Native artwork compositor](../../demo/ivory-artwork.ts) · [Canvas presentation](../../demo/ivory-display.ts) · [Playground layers](../../demo/ivory-octave.html)
- Drive travel from the keyboard’s visual state using one mounted animation loop and one depth per note. Use Ivory’s smoothstep press at reference velocity 80, about 78 ms, and its 110 ms quadratic ease-out release. Retarget from the current depth, round to one of 21 frames, and present only changed frame vectors. Keep the animation loop through annotation changes that use the same artwork. Settle when motion is disabled or reduced and dispose of the frame and media-query listener with the mount. [Motion adapter](../../src/svg/ivory-motion.ts) · [Mount lifecycle ADR](0004-lifecycle-events-and-embedded-hosts.md)

## Alternatives

- **Scale separate SVG texture patches.** This reproduced the native pixels in the two-key fixture. Independently scaling adjacent layers produced seams at the fitted sizes.
- **Mount a single native raster as an SVG image.** This fixed the seam differences in a matched-destination raster comparison. Ordinary SVG fitting and even an SVG with a prescaled backing PNG produced differences in browser screenshots. Updating the mounted SVG image also required encoding intermediate PNGs.
- **Use the existing vector bevel motion.** It supplies the public appearance and interoperable SVG path. The reference comparison exposed differences in photographed silhouettes, cavities, materials and travel that motivated a distinct local study.

[Implementation history and pixel comparisons](../IVORY_IMPLEMENTATION_HISTORY.md#native-raster-and-screen-presentation)

## Consequences

- The mounted browser study needs Canvas, local artwork and a native backing buffer. The wide study can reuse octave and column pixels while the final sampling step operates on the combined image. Rest, motion and export should be checked independently when changing the Canvas context or replacing the resampling path. [Performance record](../IVORY_PERFORMANCE.md)
- SVG remains the annotation and export path. A standalone SVG can display the same embedded native artwork with browser-specific differences at fractional fitted sizes. [Export ADR](0008-ivory-on-demand-offline-svg.md)
- Production adoption still requires an asset provenance and redistribution decision, a supported-host and memory budget, and a presentation contract for additional views. The local experiment supplies no evidence for textured Front perspective, gold tint, vertical layout or Anki parity. [Production integration plan](../IVORY_INTEGRATION_PLAN.md)

## Verification

Use Chrome and Firefox to compare native or fitted rasters and browser screenshots independently. Include individual press and release, rapid reversals, chords, resize with a held selection, and the SVG annotation layers. [Browser verification and commands](../IVORY_IMPLEMENTATION_HISTORY.md#verification-and-current-scope)
