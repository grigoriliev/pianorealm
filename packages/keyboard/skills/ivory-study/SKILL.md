---
name: ivory-study
description: Implement, debug, or verify Pianorealm's bundled Ivory Top-down skin and its local study. Use for Ivory artwork and range geometry, Canvas press and release, photographed hit testing, offline SVG export, browser parity, or animation and export benchmarks. Use for a proposed Realistic or Front perspective change when Ivory is the explicit reference.
---

# Ivory study

Read the package instructions and the latest verified Ivory checkpoint. Use the relevant ADR for the contract, the implementation history for earlier experiments, and the performance history for comparable measurements. Check the integration plan when a task proposes a public API, redistributed artwork, or another view or host. [Package instructions](../../AGENTS.md) · [Project state](../../PROJECT_STATE.md#ivory-study-documentation) · [Study ADRs](../../ARCHITECTURE.md#local-ivory-study-decisions) · [Implementation history](../../docs/IVORY_IMPLEMENTATION_HISTORY.md) · [Performance history](../../docs/IVORY_PERFORMANCE.md) · [Integration plan](../../docs/IVORY_INTEGRATION_PLAN.md)

## Start with the matching fixture

- Use the local `demo/ivory-piano-face/piano_full/` assets and `demo/ivory-piano-face/piano_88_demo.html` from the repository root. Match range, fitted CSS width, DPR, neutral material, and explicit note depth for the comparison. Keep the reference assets and generated captures local. If the reference is unavailable, report which comparisons could be run and which remain unverified. [Playground](../../demo/ivory-octave.ts) · [Fixture](../../tests/artifacts/ivory-octave-fixture.js)
- Use the smallest existing fixture that reproduces the issue. E4–F♯4 probes photographed edges and a black endpoint. D♯4–F♯4 exercises both black endpoints, context-key misses, and all 16 settled selections. C4–B4 covers every pitch class. C4–B5 adds the B4–C5 seam, and A0–C8 covers both end keys, all eight B–C seams, and dense and staggered chords.

## Preserve the study contracts

- **Presentation.** Start with the resting bed at native integer coordinates. Paint moving cavities, then moving white faces with relative-depth contact shadows, and finish with moving black caps. Scale the result once into the fitted Canvas using Ivory’s backing-store rounding. Keep labels and overlays in the SVG layer. Keep mounted motion tied to visual note state, with one frame loop, 21 poses, reversals from current depth, and immediate settling when motion is disabled or reduced. Annotation updates should preserve an in-flight frame. [Compositor](../../src/ivory/artwork.ts) · [Display](../../src/ivory/display.ts) · [Motion](../../src/svg/ivory-motion.ts) · [Presentation ADR](../../docs/decisions/0006-ivory-top-down-presentation.md)
- **Hits.** Map viewport CSS coordinates into the resting native hit map. Use the measured fit for ordinary Canvas coordinates and the inverse SVG screen transform for rotated, skewed, mirrored or nonuniformly scaled built-in mounts. Apply the alpha threshold above 80, give black caps precedence, and preserve misses in transparent gaps and on context keys. Check hits through travel, refitting, and host transforms. [Built-in coordinate mapping](../../src/svg/mount.ts) · [Range geometry](../../src/scene/ivory-study.ts) · [Hit-testing ADR](../../docs/decisions/0007-ivory-photographed-hit-testing.md)
- **Export.** Capture range, chord, and annotations at download time. Use the shared compositor and a separate backing store to encode one settled PNG asynchronously. Use `PianoKeyboard.renderToSVGAsync()` for the built-in and the private snapshot association for the local fixture. Both paths use the synchronous serializer. Reopen the SVG offline and compare its embedded artwork using Ivory’s Canvas sampling. Record direct fractional SVG display separately because browser SVG sampling can differ. [Texture validation](../../src/svg/ivory-texture.ts) · [Snapshot tests](../../tests/unit/ivory-study.test.ts) · [Export ADR](../../docs/decisions/0008-ivory-on-demand-offline-svg.md)
- **Scope.** Keep artwork plumbing package-private and pointer controls in the playground. Check the built-in contract for the supported layouts, artwork loading, and SVG API. Route changes to the public contract or to the shipped artwork through the relevant ADR. [Bundling ADR](../../docs/decisions/0009-bundled-ivory-skin.md) · [Integration plan](../../docs/IVORY_INTEGRATION_PLAN.md)

## Verify the change

Run the Ivory parity fixtures from `packages/keyboard` for rendering, motion, hits, or export changes. Both runners exercise fitted DPR 1 and 2. Check backing rasters and browser screenshots independently. Review affected press, release, reversal and held-resize cases, labels and overlays, point queries, and offline export during motion. Use the Chrome runner’s real pointer checks to cover the playground controls.

```sh
node tests/artifacts/chrome-ivory-octave.mjs
MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-ivory-octave.py
```

For built-in Ivory changes, build the package and repeat both commands with `--bundled` to exercise the classic-script distribution offline. Verify the playground or a local ESM consumer when changing the deferred asset loader.

For changes to shared scene, mount, or serialization code, also run the package type check, tests, build, and distribution checks. Use the offline bundle check when the change can affect standalone use.

```sh
npm run typecheck && npm test && npm run build && npm run test:artifacts
MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-offline.py
```

For performance work, run each Ivory runner with `--benchmark`, sequentially, before and after the change. Keep the assets, workload, fit, browser configuration and DPR comparable. Track painted update intervals, callback work, the final Canvas draw, export readiness and memory trade-offs as distinct measures. Use the parity fixtures separately from the timing run. Consult earlier findings before retrying independently scaled SVG layers, a mounted SVG image, an opaque display context or a change to the final sampling step. [Measurement method](../../docs/IVORY_PERFORMANCE.md#measurement-method) · [Earlier presentation experiments](../../docs/IVORY_IMPLEMENTATION_HISTORY.md#native-raster-and-screen-presentation) · [Tail-latency experiments](../../docs/IVORY_PERFORMANCE.md#4-tail-latency-and-reusable-poses)

Record commands, observed results, and verification gaps in the project state. Put significant experiments in the implementation or performance history and update the relevant ADR if the design contract changes. [Project state](../../PROJECT_STATE.md) · [Study ADRs](../../ARCHITECTURE.md#local-ivory-study-decisions)
