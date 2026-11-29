# `@pianorealm/keyboard` — Project State

> **Status:** Phase 10 complete, release approval pending · **Last completed phase:** Phase 10
> **Last verified:** 2026-11-22 · **Maintainer:** Project contributors

## Completion and implementation decisions

- Phase 0 is complete. The review records the approved baseline and expected results for the geometry tests. [Phase 0 review](docs/PHASE_0_REVIEW.md) · [Accepted ADRs](ARCHITECTURE.md#phase-0-review-references)
- Phase 1 meets the [completion gate](DEVELOPMENT_PLAN.md#6-phase-1--tooling-note-utilities-and-configuration). The keyboard package installs independently from a package-local lockfile and uses strict TypeScript, Vite, and Vitest. The private package has no runtime dependencies. Phase 1 established the ESM entry point and declarations for `normalizeNote`, `formatNote`, `classifyNote`, and their public types. [Repository topology ADR](../../docs/decisions/0001-repository-topology.md) · [Distribution ADR](../../docs/decisions/0002-standalone-global-namespace.md)
- MIDI integers 0–127 are canonical. Note names use C4 = 60 by default and accept enharmonic spellings across octave boundaries. The implementation requires safe-integer octave offsets and uses exact integer arithmetic so extreme valid offsets still round-trip. Ranges are inclusive and accept a single note. [Note and configuration ADR](docs/decisions/0001-notes-configuration-and-state.md) · [Package README](README.md)
- Internal configuration returns a frozen snapshot after validation. A patch replaces the range as a pair, merges declared notation and sizing fields, and uses explicit `undefined` to reset values. Patched notation applies to new range names. Existing MIDI endpoints retain their identity. Dimensions live under sizing. Defaults are horizontal, MIDI 21–108, container sizing, and white/black pitch widths and depths of 20 × 100 and 12 × 60. [Note and configuration ADR](docs/decisions/0001-notes-configuration-and-state.md) · [Layout and sizing ADR](docs/decisions/0002-layout-sizing-and-hit-testing.md)
- Phase 2 adds `src/geometry/layout.ts` and `src/geometry/hit-testing.ts`. Configuration and geometry share validation from `src/config/normalize.ts`, `src/notes/notation.ts` and `src/notes/ranges.ts`. The private layout takes a normalized MIDI range, an orientation and key dimensions in SVG user units. It counts white-key slots, centers black keys on their seams and keeps the full pitch-axis union of visible rectangles. The viewport always retains full white-key depth. The vertical layout applies the A-03 transform to the horizontal bounds. Its frozen keys are ordered whites before blacks, each in ascending MIDI order. [Layout and query ADR](docs/decisions/0002-layout-sizing-and-hit-testing.md)
- The private point query uses half-open rectangles in intrinsic coordinates and returns the topmost MIDI note or `null`. Nonnumeric coordinates throw `TypeError` and non-finite coordinates throw `RangeError`. Phase 2 left the package root exports unchanged.

## Ivory study documentation

- The chronological record covers the first C4–B4 prototype, the SVG-to-Canvas presentation decision, photographed hits, offline export and range expansion through A0–C8. The benchmark record preserves the measured iterations and the trials that were discarded. [Implementation history](docs/IVORY_IMPLEMENTATION_HISTORY.md) · [Performance history](docs/IVORY_PERFORMANCE.md)
- The study decisions cover native Canvas presentation, photographed hit testing and on-demand SVG. The original scope was the local Top-down study. The built-in adopted those decisions under a separate ADR. The performance record identifies the final draw into the fitted Chrome Canvas and the remaining long intervals in Firefox at DPR 1 as opportunities. [Study ADRs](ARCHITECTURE.md#local-ivory-study-decisions) · [Built-in Ivory](#bundled-ivory) · [Latest verified measurements](#ivory-staggered-update-latency)
- The documentation review checked 250 relative links and headings and matched all 16 benchmark table rows to the session logs. `git diff --check` passed from the repository root and `npm run test:artifacts` passed all 15 checks from `packages/keyboard`. The browser results below are evidence from the implementation runs.
- The commit review verified that showing and hiding annotations preserves the current Ivory frame during travel. The Firefox runner now waits for the destination fixture through empty navigation results. From `packages/keyboard`, `node tests/artifacts/chrome-ivory-octave.mjs` and `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-ivory-octave.py` passed all five fitted ranges at DPR 1 and 2. `npm run typecheck && npm test && npm run build && npm run test:artifacts` passed with 297 tests and 15 distribution checks. `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-offline.py` passed for both standalone bundles.
- The package instructions, README and integration plan now direct Ivory implementation, review, parity and performance tasks to the repository-local skill. [Ivory study skill](skills/ivory-study/SKILL.md)

## Bundled Ivory

- The maintainer confirmed the AI-generated source raster and selected 19 Top-down runtime PNGs to ship. `skin: 'ivory'` and the playground picker use the shared compositor and photographed hit map. `whenReady()` awaits mounted artwork and `renderToSVGAsync()` prepares an embedded settled image in the browser. The original fixture still loads local artwork through its folder picker. [Bundling ADR](docs/decisions/0009-bundled-ivory-skin.md) · [Asset provenance](src/ivory/ASSETS.md) · [Usage](README.md#ivory)
- The ESM build emitted an 87.0 kB entry and 17 unique PNGs totaling 12.04 MB. Both classic scripts embed the artwork, measuring about 16.19 MB and 16.13 MB before compression. From `packages/keyboard`, `npm run typecheck`, `npm test` (299 tests), `npm run build` and `npm run test:artifacts` (15 checks) passed. The packing check confirmed the exact PNG content set. A local Firefox smoke test also loaded the built ESM from a subdirectory, verified deferred PNG fetches, held notes, fixed and container resizing, photographed hits and stale-load cleanup, and exercised the playground's Ivory selector and click handling.
- `node tests/artifacts/chrome-ivory-octave.mjs --bundled` and `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-ivory-octave.py --bundled` passed in Chrome 158.0.8127.88 and Firefox 160.0.1. All four supported ranges matched on five animation states, including browser screenshots, at DPR 1 and 2. The checks covered a held skin switch, annotations during travel, photographed hits and an offline SVG captured before the live release. The commit review added hits at every key center under a rotated, nonuniformly scaled host and verified misses under a singular transform. The full range matched 18,203 fitted hit samples per sweep at each DPR. The embedded artwork comparison used the study's native SVG raster followed by Canvas fitting. [Bundled browser fixture](tests/artifacts/ivory-bundled-fixture.js)
- The same Chrome and Firefox commands without `--bundled` passed all five local study ranges at both DPRs. `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-offline.py` passed for both built classic scripts. `git diff --check` passed, and all 19 packaged source PNGs matched the local derivatives byte for byte.
- The commit review exercised the installed ESM package in a scratch Vite 7 app in Firefox. The default development prebundle broke the relative PNG URLs. Both the development server with `@pianorealm/keyboard` in `optimizeDeps.exclude` and the default `vite build` and `vite preview` flow mounted Ivory and exported a textured SVG successfully. [Consumer setup](README.md#ivory)
- The built-in uses horizontal Top-down, the verified ranges and the reference timings. The Linux Anki reviewer check passed for the ranges below. Textured Front perspective, additional ranges and peak memory in embedded hosts remain open. [Ivory reviewer verification](#ivory-in-anki-desktop)

### Ivory in Anki Desktop

- Anki Desktop 26.09.3 on Debian 13.8 x86-64 ran at DPR 1 and 2 with QtWebEngine 6.11.2 / Chromium 140. The runner used disposable offscreen profiles in network namespaces with only loopback for Anki's local media server. It set the Qt scale and checked the actual reviewer DPR and Canvas backing dimensions. The reviewer loaded the built minified classic script from collection media. [Anki fixture](tests/anki/ivory.js)
- The D♯4–F♯4 backing store measured 350 × 311 at DPR 1 and 699 × 621 at DPR 2. E4 and F♯4 each showed intermediate press and release frames at both ratios. Twelve photographed probes matched at rest and during travel, covering both black endpoints, transparent cap edges, an exposed white surface under the shorter cap, the E4–F4 seam and the unplayable context whites. In C4–B5, the B4–C5 seam probes returned MIDI 71, a miss and MIDI 72.
- `renderToSVGAsync()` captured the E4 and F♯4 chord before the live selection was released. The fitted raster of the embedded PNG matched the held Canvas byte for byte. The 844 × 750 file contained four labels, two pressed markers and the cyan overlay. A separate reviewer card displayed the file from local media without keyboard scripts and rasterized the overlay center to RGBA `[35, 198, 236, 255]`.
- The A0–C8 fixture fit the entire keyboard inside the reviewer at 759.5 CSS px. The backing store measured 759 × 52 at DPR 1 and 1519 × 105 at DPR 2. A0, C1, C♯4, E4, B4, C5, C♯6 and C8 pressed and released in two staggered batches. The DPR 2 run sampled four intermediate press frames and five intermediate release frames on each note. At both ratios all 28 photographed probes matched throughout travel, including both end keys, misses just outside the keyboard, and the B key, gap and C key at each of the eight octave joins.
- The full-range 10,868 × 750 export embedded the held chord, 88 labels, eight pressed markers and two endpoint overlays. At both DPRs the fitted artwork matched the held Canvas byte for byte, and export left the live released frame intact. The scriptless reviewer card reopened it from local media and rasterized the A0 and C8 overlays to RGBA `[35, 198, 236, 255]` and `[226, 33, 119, 255]`.
- From `packages/keyboard`, `npm run build` and `python3 -B -m unittest discover -s tests/anki` passed. `python3 -B tests/anki/run.py --anki /tmp/pianorealm-anki-front/anki-26.9.3-linux-x86_64.tar/anki --dpr 2 --report /tmp/pianorealm-anki-ivory-dpr2.RXHr2y/report.jsonl` passed the guide and both Ivory fixtures. The default DPR 1 invocation also passed and wrote `/tmp/pianorealm-anki-ivory-dpr1.SqupKw/report.jsonl`. Sync, other Desktop platforms and mobile clients remain unverified. [Compatibility matrix](docs/guides/anki-integration.md#compatibility-matrix)

## Ivory integration preparation

- The [Ivory parity plan](docs/IVORY_INTEGRATION_PLAN.md) targets the photographed surfaces and full key travel in both views. The earlier bevel and camera work provided the baseline for the [local Top-down prototype](#local-ivory-top-down-prototype). Artwork rights, an offline shared image representation, and exact scrolled Front perspective remain open.
- Fresh baseline from the current checkout. `npm run typecheck && npm test` passed all 289 keyboard tests. `npm run build` passed in a scratch copy. From `demo/ivory-piano-face`, `cmp ../ivory_front_aligned_demo.html piano_88_demo.html`, `sha256sum --quiet -c SHA256SUMS.txt`, and `python3 -B tests/test_assets.py` passed. `python3 -B tests/test_front_faces.py` stopped at import because NumPy is unavailable in the local Python environment.
- Captured both views offline in Firefox 160.0.1 using `IVORY_CAPTURE_VIEW=top MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B /tmp/pianorealm-ivory-parity.Kl56Rt/capture.py` and the same command with `IVORY_CAPTURE_VIEW=perspective`. Both runs verified six C4–B4 states at 600 CSS px and DPR 1. At that width, Ivory measured 307 px high in Top-down and 178 px in Front perspective, compared with 429 and 249 px for default Realistic geometry. The comparison isolates neutral motion with Realistic markers hidden. Realistic shows its settled pressed shape in both intermediate and full-travel rows. This run did not measure timing parity.
- On 2026-11-28, inventoried the Ivory prototype and both historical archives and recorded a staged plan. The first milestone compares top-down appearance and key travel over one octave in the existing Realistic SVG scene. Front perspective follows once the top-down milestone passes review. Rights to the artwork, derivatives, and prototype code need to be recorded before incorporating that material. [Integration plan](docs/IVORY_INTEGRATION_PLAN.md)
- Verified Ivory’s asset checks and checksums, all 61 history inventory entries, and a byte-identical standalone HTML rebundle from supplied assets. Keyboard type checking and the scratch build passed. Vitest reproduced the four pressed-color failures below (274 of 278 passed). The artifact suite passed 14 of 15 checks with the known nested `npm pack` issue. Direct offline packing, install, declaration compilation, and Node SVG rendering passed. [Commands and verification limits](docs/IVORY_INTEGRATION_PLAN.md#baseline-verified-on-2026-11-28)
- The added `demo/ivory_front_aligned_demo.html` matches the project’s standalone bundle byte for byte and contains both views.
- Captured C4–B4 in both renderers at 600 CSS px wide and DPR 1, with their original proportions. The six rows show neutral rest, E4 and F♯4 individually at half and full Ivory travel, and the F♯4–G4–A4 chord at full travel. Ivory used `setColor(null)` and explicit `setKeyDepth()` values. Mounted Realistic used `pressedMode: 'both'` and disabled transitions for the stills. Its half- and full-travel rows therefore show the same settled pressed state. [Top-down comparison](../../demo/ivory-top-down-comparison.png)
- `npm run build` passed in a scratch copy of the current keyboard package. `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B /tmp/pianorealm-top-down.7xpXkA/capture.py` passed in Firefox 160.0.1 offline. The scratch fixture used the standalone Ivory module and the freshly built keyboard bundle and verified note ranges, active notes, Ivory depths, view, and display widths. The exported PNG is 1308 × 3089. This capture covers the depicted stills.
- The captured key faces informed the [Realistic key travel prototype](#realistic-key-travel-prototype).

## Ivory staggered update latency

The full-range study now decodes each local atlas into reusable native-size sprite bitmaps when the browser supports them. It precomposes the rows below the black caps for each of the 20 moving white-key frames and reuses contact gradients with matching geometry and depth. The lower pose atlas uses about 31.7 MiB of additional raw RGBA storage. The display Canvas samples one native composite at the fitted size. Export captures a settled native composite and embeds one PNG.

The table uses a fresh headless baseline on Chrome 158.0.8127.88 and Firefox 160.0.1, collected before editing. The input batches, 759.5 CSS px fit, warm-up and sample counts match the earlier benchmark. Chrome reported software Canvas rasterization on this host. Its baseline varied across runs, from about 33.4 ms at p95 in the earlier pass to 50.0 ms in the fresh run. Times are in milliseconds.

| Browser and DPR | Staggered update interval p95 | Staggered frame work p95 | All-88 SVG ready median | Final intervals over 25 ms |
| --- | ---: | ---: | ---: | ---: |
| Chrome 1 | 50.0 → 33.4 | 34.2 → 23.0 | 177.5 → 173.3 | 36 / 95 |
| Chrome 2 | 50.0 → 33.4 | 34.8 → 23.0 | 171.7 → 172.4 | 30 / 102 |
| Firefox 1 | 33.54 → 33.44 | 28 → 17 | 112 → 115 | 13 / 108 |
| Firefox 2 | 33.78 → 17.30 | 27 → 16 | 107 → 114 | 2 / 120 |

The final median update interval was near 16.7 ms in all four configurations. Simultaneous all-88 frame work was at or below 12 ms at p95. The all-88 and spread-chord SVG sizes matched the baseline in both browsers. An opaque display context changed Chrome's on-screen sampling and was discarded before the final benchmark. The next latency target is the final Chrome draw into the fitted Canvas, which reached 8.7–9.0 ms at p95, and the roughly 12% of Firefox DPR 1 intervals that crossed 25 ms.

- From `packages/keyboard`, `node tests/artifacts/chrome-ivory-octave.mjs --benchmark` and `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-ivory-octave.py --benchmark` passed before and after at both DPRs.
- `node tests/artifacts/chrome-ivory-octave.mjs` and `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-ivory-octave.py` passed all five fitted ranges at both DPRs, plus Firefox’s native octave. The full-range checks matched Ivory on 120 sampled frames, five on-screen phases, simultaneous and staggered dense chords, and seven sweeps of 25,176 hit points spanning all eight octave seams and both endpoints. Both dense downloads captured the settled selection while the live keys released. Offline artwork matched with Ivory’s Canvas sampling. The direct SVG control showed the previously observed fractional resampling differences.
- `npm run typecheck && npm test && npm run build` passed with 297 tests. `npm run test:artifacts` passed all 15 checks. `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-offline.py` passed for both standalone bundles.

## Ivory staggered 88-key animation

When complete octaves have different depths, the A0–C8 compositor redraws only the affected white-key columns. It shares matching column tops across octaves using the white key and adjacent cap depths. Below the caps and contact shadows, only the white key’s depth can change its pixels. Those rows stay in place through cap-only motion. The column scratch adds about 0.38 MiB of raw RGBA pixel storage. Composition retains integer native coordinates for the single fitted Canvas resample and the offline SVG snapshot.

The headless Chrome 158.0.8127.88 and Firefox 160.0.1 runs used the existing four-batch staggered workload, six measured press/release cycles after warm-up, and a fitted width of 759.5 CSS px. SVG figures are medians over five downloads of all 88 settled notes. Times are in milliseconds.

| Browser and DPR | Staggered update interval median | Staggered frame work p95 | All-88 SVG ready median |
| --- | ---: | ---: | ---: |
| Chrome 1 | 33.3 → 16.8 | 32.8 → 29.3 | 165.7 → 164.5 |
| Chrome 2 | 33.3 → 16.7 | 33.2 → 29.4 | 164.2 → 161.8 |
| Firefox 1 | 33.22 → 17.10 | 30 → 25 | 103 → 99 |
| Firefox 2 | 33.20 → 17.12 | 29 → 27 | 105 → 111 |

The staggered update interval at p95 was 33.28–33.4 ms after this pass. The simultaneous all-88 case retained median update intervals of 16.7–17.08 ms, and both export sizes stayed the same. [Update latency follow-up](#ivory-staggered-update-latency)

- From `packages/keyboard`, `node tests/artifacts/chrome-ivory-octave.mjs --benchmark` and `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-ivory-octave.py --benchmark` passed before and after at both DPRs.
- `node tests/artifacts/chrome-ivory-octave.mjs` and `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-ivory-octave.py` passed all five fitted ranges at both DPRs, plus the native octave in Firefox. A0–C8 matched Ivory on 120 sampled frames, five on-screen states, simultaneous and staggered dense chords, and the new check with held whites and moving caps. Seven sweeps of 25,176 points each matched all eight octave seams, both endpoints, and the cap edges during that motion. Both dense exports captured their settled notes during the live release and matched the offline reference with Ivory’s Canvas sampling. Direct SVG rendering at fractional widths continued to show browser resampling differences.
- `npm run typecheck && npm test && npm run build` passed with 297 tests. `npm run test:artifacts` passed all 15 checks. `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-offline.py` passed for both standalone bundles.

## Ivory dense 88-key animation

A0–C8 now composites each distinct depth pattern once per frame when multiple complete octaves share it. It copies the result to those octaves in integer native coordinates. A0 and C8 keep their own repaired edge artwork. A fully active octave can also reuse its cavity background while painting its independently moving surfaces and relative-depth shadows. These paths use up to three octave-sized buffers, about 12.6 MiB of raw RGBA storage. Presentation applies the same single fitted Canvas resample as Ivory, and the on-demand export embeds one settled native PNG.

Chrome 158.0.8127.88 and Firefox 160.0.1 ran the same headless benchmark before and after at 759.5 CSS px. Backing sizes were 759 × 52 and 1519 × 105. The new staggered workload presses and releases all keys in four batches with different pitch-class patterns in each octave. Each result covers six measured press/release cycles and five held-chord exports after warm-up. Times are in milliseconds.

| Browser and DPR | Simultaneous 88 frame work p95 | Simultaneous median update interval | Staggered 88 frame work p95 | Held 88 SVG ready median |
| --- | ---: | ---: | ---: | ---: |
| Chrome 1 | 32.2 → 14.3 | 33.3 → 16.7 | 40.4 → 33.0 | 160.0 → 165.7 |
| Chrome 2 | 39.8 → 15.6 | 33.3 → 16.7 | 37.6 → 33.3 | 159.0 → 161.3 |
| Firefox 1 | 34 → 16 | 33.34 → 17.06 | 37 → 31 | 104 → 104 |
| Firefox 2 | 32 → 17 | 33.32 → 17.04 | 33 → 30 | 102 → 101 |

Staggered update spacing stayed near 33 ms at the median. Single-key frame work reached 1.9–3 ms at p95 and the spread 11-key chord reached 9.6–11 ms. The all-88 SVG sizes were 6,077,096 bytes in Chrome and 3,020,040 bytes in Firefox in both runs. [Staggered animation follow-up](#ivory-staggered-88-key-animation)

- From `packages/keyboard`, `node tests/artifacts/chrome-ivory-octave.mjs --benchmark` and `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-ivory-octave.py --benchmark` passed before and after at both DPRs.
- `node tests/artifacts/chrome-ivory-octave.mjs` and `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-ivory-octave.py` passed all five fitted ranges at both DPRs, plus the native octave in Firefox. A0–C8 matched Ivory on equal-depth and staggered dense motion, cross-octave chords, and the five on-screen states. Six hit sweeps of 25,176 points each checked all eight octave seams, both endpoints, and the half-pressed 88-key chord. The offline SVG captured the settled chord while the live Canvas released all keys. Its artwork matched Ivory with the same Canvas sampling. Direct SVG rendering at fractional widths gave the previously observed browser resampling differences.
- `npm run typecheck && npm test && npm run build` passed with 297 tests. `npm run test:artifacts` passed all 15 checks. `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-offline.py` passed for both standalone bundles.

## Ivory full-range performance

The A0–C8 compositor now redraws octave bands whose frames changed. White keys without a contact shadow draw directly from the atlas. The display scales one native composite into the fitted Canvas. Downloads capture the selected notes and annotations at click time and encode one PNG asynchronously. The shared SVG writer embeds the settled snapshot offline. XML validation uses a Unicode-aware scan for large attributes, covering invalid XML code points and unpaired surrogates.

The same local headless benchmark ran before and after in Chrome 158.0.8127.88 and Firefox 160.0.1. The keyboard was fitted to 759.5 CSS px, with backing stores of 759 × 52 at DPR 1 and 1519 × 105 at DPR 2. The animation measures synchronous work per painted `requestAnimationFrame` callback over six press/release cycles per workload after warm-up. It also records painted callback spacing and updates per press and release. The export starts from a settled chord. It measures click-handler duration, time until the downloadable SVG is ready, PNG encoding, SVG serialization, and output bytes over five downloads per chord after warm-up. Timings are local browser measurements in milliseconds.

| Browser and DPR | Single key frame p95 | Spread 11 frame p95 | All 88 frame p95 | Spread 11 export ready median | All 88 export ready median | All 88 click handler median |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Chrome 1 | 8.9 → 2.4 | 14.4 → 10.5 | 54.8 → 38.1 | 245.8 → 171.1 | 269.4 → 158.8 | 269.4 → 0.1 |
| Chrome 2 | 8.9 → 2.4 | 14.0 → 10.7 | 55.2 → 35.9 | 248.5 → 168.1 | 271.7 → 162.1 | 271.6 → 0.1 |
| Firefox 1 | 10 → 3 | 14 → 13 | 36 → 34 | 143 → 125 | 142 → 103 | 142 → 9 |
| Firefox 2 | 11 → 3 | 14 → 12 | 37 → 32 | 141 → 126 | 136 → 103 | 136 → 9 |

Single-key and spread-chord callbacks arrived about every 17 ms. This pass left the all-88 workload over the 16.7 ms frame budget, with median callback spacing around 33 ms in both browsers. PNG encoding dominated the time to a ready export, with a median of 72 to 113 ms depending on browser and chord. SVG writing fell from roughly 47–50 ms to 4–5 ms in Chrome and from 25–33 ms to 15–19 ms in Firefox. Output for the two chords was 6.08–6.55 MB in Chrome and 3.02–3.87 MB in Firefox with the browsers' PNG encoders. [Dense animation follow-up](#ivory-dense-88-key-animation)

- From `packages/keyboard`, `node tests/artifacts/chrome-ivory-octave.mjs --benchmark` and `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-ivory-octave.py --benchmark` both completed at both DPRs.
- `node tests/artifacts/chrome-ivory-octave.mjs` and `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-ivory-octave.py` passed all five fitted ranges at both DPRs, plus the native octave in Firefox. The full-range fixture matched Ivory on all 120 sampled frames, five on-screen states, and 25,176 hit samples in each of five sweeps per DPR, including the endpoints and seams. It also exported an all-key press while the Canvas returned to rest and verified the captured settled chord against Ivory. The offline artwork matched using Ivory’s Canvas resampling. Direct SVG display at the fitted fractional width continued to show browser resampling differences.
- `npm run typecheck && npm test && npm run build` passed with 297 tests. `npm run test:artifacts` returned 14 of 15 checks in the sandbox because nested `npm pack` produced empty stdout. The rerun with subprocess access passed all 15. `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-offline.py` passed for both standard standalone bundles.
- The next bounded task is to use these measurements and the remaining all-key frame cost to set budgets for the production asset and presentation decision. [Ivory integration plan](docs/IVORY_INTEGRATION_PLAN.md)

## Ivory full 88-key study

- **A0–C8** now animates all 88 keys in the local Top-down study. It reuses the octave assets for every pitch class and preserves separate MIDI identities. The native composite is 10,868 × 750 pixels. Complete interior octaves draw directly from the resting artwork. The A0 and C8 endpoint tiles use Ivory's notch repairs. The same native positions feed hit masks, annotations, and the offline SVG.
- From `packages/keyboard`, `node tests/artifacts/chrome-ivory-octave.mjs` and `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-ivory-octave.py` verified the 88-key fixture in Chrome 158.0.8127.88 and Firefox 160.0.1. Both matched Ivory on 120 sampled motion frames, six cross-octave chords and their on-demand SVG exports, a held resize, and five on-screen animation states. Each of five hit sweeps matched 25,176 points per DPR, including all 88 key centers, both end keys, and each of the eight B–C seams and their photographed gaps. The fitted width was 759.5 CSS px, with backing stores of 759 × 52 at DPR 1 and 1519 × 105 at DPR 2.
- Chrome additionally checked ten real mouse targets and reopened the annotated 88-key SVG file offline at both DPRs. With Ivory-equivalent Canvas sampling, the exported image matched. Direct fitted SVG scaling in Chrome differed from the Canvas path at both DPRs.
- `npm run typecheck && npm test && npm run build` passed with 297 tests. `npm run test:artifacts` passed all 15 checks. `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-offline.py` passed for both standard standalone bundles. The next bounded task is to measure full-range frame and export costs as input to the production asset and presentation decision. [Parity plan](docs/IVORY_INTEGRATION_PLAN.md)

## Ivory two-octave study

- **C4–B5** now animates all 24 notes. It reuses the single-octave assets and shifts the second octave by 1464 native pixels. Canvas, resting hit masks, and SVG annotations use those world positions. The fitted display follows Ivory's key-width arithmetic so both renderers choose the same backing-store size at fractional rounding boundaries.
- The B4–C5 checks sample both sides of the join and the inactive photographed gap. The test also covers six cross-octave chords, real mouse hits in both octaves, and the full 24-note hold. Offline export still encodes one selected chord without preparing the other selections.
- From `packages/keyboard`, `node tests/artifacts/chrome-ivory-octave.mjs` and `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-ivory-octave.py` passed in Chrome 158.0.8127.88 and Firefox 160.0.1. At 759.5 CSS px, each DPR run matched 240 sampled single-key frames, six cross-octave chords, five sweeps of 77,586 hit points, and the on-demand exports with Ivory's Canvas sampling. Both browsers also exercised a held resize to 757.5 CSS px. Chrome clicked all 24 notes and reopened the annotated 24-note SVG offline. The fitted backing sizes were 759 × 195 and 1519 × 389. Chrome's direct SVG scaling at DPR 1 still differs from the Canvas path.
- `npm run typecheck && npm test && npm run build` passed with 296 tests. `npm run test:artifacts` passed all 15 checks. `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-offline.py` passed for both standard standalone bundles. The next bounded task is to measure texture and export costs for a wider fixture before extending the supported study ranges. [Parity plan](docs/IVORY_INTEGRATION_PLAN.md)

## Ivory full-octave animation

- All twelve notes now animate in the local C4–B4 study. Buttons and photographed pointer hits toggle each note. A shared native tile table aligns the Canvas, resting hit masks, and SVG annotations. The compositor uses each white key's actual width and derives each contact shadow from the relative depth of its neighboring black caps. Export still encodes one settled PNG from the selected notes on demand.
- From `packages/keyboard`, `node tests/artifacts/chrome-ivory-octave.mjs` and `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-ivory-octave.py` passed in Chrome 158.0.8127.88 and Firefox 160.0.1. At 599.5 CSS px and DPR 1 and 2, 504 individual press/release frames, six representative staggered chords and their offline exports, five on-screen states with all twelve notes, and five sweeps of 36,754 photographed hit samples per DPR matched Ivory. The fixture also checks held resize, labels and overlays, export during motion, and the annotated full-octave SVG. The fitted SVG raster comparison uses the same Canvas sampling as Ivory. Direct SVG scaling at Chrome DPR 1 still differs.
- `npm run typecheck && npm test && npm run build` passed with 295 tests. `npm run test:artifacts` passed all 15 checks. `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-offline.py` passed for both standard standalone bundles. The next bounded task is to measure wider-range export and live composition costs before expanding beyond the octave. [Parity plan](docs/IVORY_INTEGRATION_PLAN.md)

## Ivory export on demand

- The local study now encodes the selected chord only when downloading. It supplies one native PNG and its selected notes to the shared SVG scene. The DOM-free `PianoKeyboard.renderToSVG()` path rejects missing or mismatched snapshots. The live Canvas still uses the same compositor and animation scheduling. Loading, playing, and switching ranges require no PNG encodes.
- From `packages/keyboard`, `node tests/artifacts/chrome-ivory-octave.mjs` and `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-ivory-octave.py` passed in Chrome 158.0.8127.88 and Firefox 160.0.1. All 16 D♯4–F♯4 selections matched Ivory offline at the fitted Canvas dimensions for DPR 1 and 2. Each download encoded exactly one PNG. A download during press left the live half-pressed image intact and captured the settled four-note chord. Reopening the annotated SVG, 168 individual frame checks, the staggered chords, and all edge sweeps passed. Direct SVG scaling in Chrome at fitted DPR 1 still differs from the matching Canvas path.
- `npm run typecheck && npm test && npm run build` passed with 294 tests. `npm run test:artifacts` passed all 15 checks. `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-offline.py` passed for both standard standalone bundles. The on-demand compositor remains local to the playground. A next bounded task is to measure the export cost at a wider range and decide how to supply textures for a production version. [Parity plan](docs/IVORY_INTEGRATION_PLAN.md)

## Ivory four-key animation

- F4 joined the local D♯4–F♯4 study, allowing all four notes to respond to buttons and photographed hit masks. The compositor clears the moving cavities, draws the moving white surfaces, and then draws the black caps. The E4 and F4 shadows follow each white key's depth relative to its neighboring cap. The initial export prepared sixteen settled composites before the [on-demand export](#ivory-export-on-demand) replaced that preparation.
- From `packages/keyboard`, `node tests/artifacts/chrome-ivory-octave.mjs` and `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-ivory-octave.py` passed at DPR 1 and 2. At 349.5 CSS px, both browsers matched Ivory on 168 individual press/release frame comparisons, staggered chord travel, five on-screen four-key states, and five sweeps of 15,386 edge samples per DPR. All sixteen settled SVGs matched using Ivory-equivalent Canvas scaling. Chrome verified mouse clicks for all four notes and reopened the annotated four-note chord offline. Direct SVG scaling in Chrome still differed from the Canvas display at the fitted DPR 1 size.
- `npm run typecheck && npm test && npm run build` passed with 293 tests. `npm run test:artifacts` passed all 15 checks. `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-offline.py` passed for both standard standalone bundles.

## Ivory chord animation

- D♯4 now takes part in the local D♯4–F♯4 study. It has its own button and responds to the photographed hit mask. The compositor draws all moving cavities, then E4 and the black caps in painter order. E4’s contact shadow follows its depth relative to D♯4. Eight prepared PNGs cover the settled selections, and the regular DOM-free `PianoKeyboard.renderToSVG()` path embeds the selected composite.
- From `packages/keyboard`, `node tests/artifacts/chrome-ivory-octave.mjs` and `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-ivory-octave.py` passed in Chrome 158.0.8127.88 and Firefox 160.0.1 at DPR 1 and 2. At 349.5 CSS px, 126 fitted single-note frame comparisons, staggered three-key travel and release, all eight settled offline rasters, and five on-screen captures matched Ivory. All 15,386 hits in each of five edge sweeps matched at each DPR. The checks exercised a held resize, exporting the settled chord during motion, and an offline annotated SVG. Chrome also verified mouse clicks for all three animated notes and reopened the standalone file offline. Direct SVG scaling in Chrome at DPR 1 still differs from Canvas. The matching export comparison used the same Canvas sampling as Ivory.
- `npm run typecheck && npm test && npm run build` passed with 293 tests. `npm run test:artifacts` passed all 15 checks. `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-offline.py` passed for both standard standalone bundles. The animation remains scoped to the local study. The next bounded task is to review how settled export preparation would scale to more animated keys before widening the fixture. [Parity plan](docs/IVORY_INTEGRATION_PLAN.md)

## Ivory range with two black endpoints

- The initial **D♯4–F♯4** fixture used an 844 × 750 native composite with D4 and G4 as unplayable visual context. Resting masks resolved both black caps and their edges. The first version animated E4 and F♯4, with D♯4 travel added in the [chord study](#ivory-chord-animation).
- From `packages/keyboard`, `node tests/artifacts/chrome-ivory-octave.mjs` passed in Chrome 158.0.8127.88 and `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-ivory-octave.py` passed in Firefox 160.0.1. At 349.5 CSS px both browsers matched Ivory in 84 fitted animation comparisons and five screenshots at DPR 1 and 2. Each of five sweeps matched all 15,386 hit samples per DPR. The tests verify both black endpoint masks, misses on the context keys, held resize, and the offline annotated export. Chrome also verified real E4 and F♯4 clicks, retaining held F♯4 across range switches, and opening the exported file offline. Chrome's directly scaled SVG still differs from the Canvas reference at the tested DPR 1 size.
- `npm run typecheck && npm test && npm run build` passed with 293 tests. `npm run test:artifacts` passed all 15 checks. `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-offline.py` passed for both standard standalone bundles. The next bounded task is to decide whether to extend animation to additional notes or formalize a production asset and presentation contract first. [Parity plan](docs/IVORY_INTEGRATION_PLAN.md)

## Ivory partial range

- The local Top-down study offers **E4–F♯4** alongside C4–B4. The partial fixture reproduces Ivory's closed left notch on E4 and the visible G4 context beside the final F♯4. G4 contributes pixels to the native 632 × 750 composite and returns no hit. The scene and SVG export expose only E4, F4 and F♯4. The same range-specific tile parts drive resting artwork, motion, cavities and hit masks.
- `node tests/artifacts/chrome-ivory-octave.mjs` passed in Chrome 158.0.8127.88. At 299.5 CSS px it checked 84 fitted press/release frames, five on-screen states, and 13,308 hit samples in each of five sweeps per DPR, with zero mismatches against Ivory. Backing stores were 300 × 355 at DPR 1 and 599 × 711 at DPR 2. The test included contextual G4 misses, resizes with notes held, annotations, real mouse clicks, held F♯4 through two range changes, and offline reopening of the annotated SVG at each DPR. Chrome's direct DPR 1 SVG resampling still differs from the Canvas path. The embedded artwork matched when resampled through Canvas.
- `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-ivory-octave.py` passed in Firefox 160.0.1. The same fitted animations, edge sweeps, held resizes, offline raster exports and on-screen Canvas captures matched at both DPRs. The direct mounted SVG control still differed from Canvas at the fractional CSS width.
- From `packages/keyboard`, `npm run typecheck && npm test && npm run build && npm run test:artifacts` passed with 292 tests and 15 distribution checks. `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-offline.py` passed for both standard standalone bundles. The trailing endpoint fixture was followed by the [range with two black endpoints](#ivory-range-with-two-black-endpoints).

## Ivory photographed hit edges

- The local C4–B4 study now builds a native note map from the resting atlas alpha, using Ivory's threshold of greater than 80. Transparent seams resolve to no note. Opaque black caps take precedence where they overlap whites. The mounted lookup maps client coordinates through the fitted Canvas bounds, including after resize. The hit map is fixed through travel and is used only when the private Ivory scene is active. Static SVG serialization uses only the prepared settled appearance.
- From `packages/keyboard`, `node tests/artifacts/chrome-ivory-octave.mjs` and `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-ivory-octave.py` passed in Chrome 158.0.8127.88 and Firefox 160.0.1. The logical rectangle baseline disagreed with Ivory at 6,403 of 13,308 sampled points around the E4 and F♯4 seams and surrounding caps. The alpha lookup matched every point at DPR 1 and 2 in five sweeps covering rest, half press, the held chord after refitting, mid-release and released state. All 84 fitted animation frames and all five on-screen states still matched at both DPRs. Chrome also verified real mouse hits and reopened the annotated SVG offline.
- `npm run typecheck && npm test && npm run build` passed with 291 tests. `npm run test:artifacts` passed all 15 distribution checks. `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-offline.py` passed for both standard standalone bundles. The edge comparison covers the local horizontal Top-down fixture. The next bounded task is to review the Canvas and hit map contracts for partial ranges before extending the artwork. [Parity plan](docs/IVORY_INTEGRATION_PLAN.md)

## Ivory Chrome and Canvas layering

- The playground keeps the SVG labels and overlays visible above Canvas while hiding the SVG key artwork. **Labels and overlays** toggles both layers and includes them in downloads. Pointer clicks on the SVG surface route through `getNoteAtPoint()` to the E4 and F♯4 controls. The initial test used the logical key bounds before the [photographed hit edge update](#ivory-photographed-hit-edges).
- From `packages/keyboard`, `node tests/artifacts/chrome-ivory-octave.mjs` passed with Google Chrome 158.0.8127.88 headless, a temporary profile and CDP networking disabled. At 599.5 CSS px it matched all 84 fitted press/release frames and five on-screen states at both DPRs, with backing sizes of 600 × 307 and 1199 × 614. It also verified the held chord on resize, both visible SVG labels and colored markers over a half-pressed Canvas, actual Chrome mouse presses and releases on both keys, and local annotated SVG files reopened offline at both DPRs.
- Chrome decoded the offline settled composite and matched Ivory after Canvas resampling. When Chrome scaled the SVG directly to the fitted destination, DPR 1 differed in 123,415 pixels with a maximum channel delta of 36 out of 255. The tested direct SVG raster at DPR 2 matched. This distinction is independent of the on-screen Canvas match.
- `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-ivory-octave.py` passed in Firefox 160.0.1 with the updated hit tests and offline export. `npm run typecheck && npm test && npm run build` passed with all 291 tests.

## Ivory fitted display parity

- The direct SVG control and Ivory's Canvas used the same held composite and the same 599.5 CSS px screen rectangle. The direct SVG still differed in 155,317 pixels at DPR 1 and 460,308 at DPR 2. The direct SVG maps its native image through a fractional viewBox. Ivory first scales into a rounded device-pixel backing store and Firefox then paints that Canvas at the CSS size. Matching the source composite alone left this display-path difference.
- The playground now paints through an HTML Canvas with Ivory's backing-store dimensions. It redraws from the existing native composite on frame changes and resizes. This removes PNG encoding from live travel. The regular SVG scene still owns keyboard state and `PianoKeyboard.renderToSVG()` embeds the precomposed settled PNG, including when exported during travel.
- From `packages/keyboard`, `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-ivory-octave.py` passed offline in Firefox 160.0.1. Each of the 84 neutral press/release comparisons matched at native size and at the fitted backing dimensions for DPR 1 and 2. At both DPRs, all five screen captures matched exactly at rest, half press, held, mid-release and release. The same test checked refitting a held chord at 487.25 CSS px and reopening the settled SVG at both fitted backing sizes. One headless run observed five press draw calls and seven release draw calls for E4. The offline chord SVG measured 1,338,861 bytes.
- `npm run typecheck && npm test && npm run build && npm run test:artifacts` passed with 291 tests and 15 distribution checks. `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-offline.py` passed for both standalone bundles. The Canvas presenter remains local to the two-key playground. The next bounded task is to evaluate live Canvas layering, annotation and hit geometry, and other target browsers before expanding the material. [Parity plan](docs/IVORY_INTEGRATION_PLAN.md)

## Single-image Ivory composite

- The local C4–B4 study now applies the E4 and F♯4 patches at native integer coordinates and updates one SVG image per changed frame pair. The demo prepares four settled PNGs. The shared scene selects one for `PianoKeyboard.renderToSVG()`, including during motion, without Canvas or DOM APIs in the serializer.
- From `packages/keyboard`, `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-ivory-octave.py` passed in offline Firefox 160.0.1. All 84 native press/release frame comparisons passed. At 599.5 CSS px, six matched-destination raster comparisons per DPR matched Ivory exactly, including rest, half press, the settled chord, mid-release, release and the reopened export. Firefox used real DPR 1 and 2 and Ivory's rounded 600 × 307 and 1199 × 614 backing dimensions, respectively. The test maps the complete SVG artwork to those destination dimensions.
- The on-screen held chord at the same fractional CSS size still differed with ordinary SVG sizing. Firefox screenshots differed in 155,317 pixels at DPR 1 (maximum channel delta 183/255) and 460,308 at DPR 2 (maximum 16/255). In the scratch `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B /tmp/pianorealm-ivory-screen.cwVoCf/screen.py` probe, giving the on-screen SVG Ivory's exact prescaled backing PNG still left differences at both DPRs. At DPR 2 those fell to 1,226 pixels with a maximum delta of 1/255. The matched raster result and the mounted screenshot result cover different paths.
- The settled two-note SVG was 1,338,861 bytes, compared with 1,649,724 in the layered study. One ordinary headless run observed three press and four release image updates, compared with four and six in the earlier run. Encoding the full PNG on a changed intermediate frame adds work. The next bounded task is to profile frame delivery and compare matched SVG and Canvas painting at fractional CSS sizes before expanding the study. [Parity plan](docs/IVORY_INTEGRATION_PLAN.md)
- `npm run typecheck && npm test && npm run build` passed with 291 tests. `npm run test:artifacts` passed all 15 checks. `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-offline.py` passed with both standalone bundles.

## Shared SVG Ivory study

- The earlier layered C4–B4 Top-down study mounted a Realistic SVG scene containing the neutral octave and two keyed image patches. Native preparation baked each frame's cavity and shadow into its patch. `PianoKeyboard.renderToSVG()` serialized the same scene's settled patches as embedded PNGs. The experiment used an internal per-options association and local files supplied through the playground.
- `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-ivory-octave.py` passed in Firefox 160.0.1 offline. All 84 native press/release frame rasters matched Ivory exactly. The browser also checked chord timing, quick reversal, motion-off behavior, and settled export during motion. One ordinary animation run displayed four press updates and six release updates. The two-note SVG reopened offline, matched the native settled chord, and measured 1,649,724 bytes. This run prepared and loaded the artwork in about 504 ms.
- From `packages/keyboard`, `npm run typecheck && npm test && npm run build` passed, including all 291 tests and a DOM-free study serialization test. `npm run test:artifacts` passed all 15 checks. `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-offline.py` passed with both rebuilt standalone bundles. `git diff --check` passed.
- At a nominal 599.5 CSS px fitted width, the same Firefox SVG resampling check compared the layered chord with a single embedded native composite. The layer approach differed in 10,214 pixels at DPR 1 and 67,473 at DPR 2. Maximum channel deltas were 54 and 74 out of 255. The result led to the [single-image composite](#single-image-ivory-composite).

## Local Ivory Top-down prototype

- The initial playground used a C4–B4 Canvas comparison driven by public pressed-note events. It loaded the neutral octave image and E4 and F♯4 atlases and cavities, redrew at native resolution when a sprite frame changed, and embedded the settled composite in a scriptless SVG download. The [shared SVG study](#shared-svg-ivory-study) superseded the initial browser-only export. [Run instructions](README.md#development-demo)
- From `packages/keyboard`, `npm run typecheck && npm test && npm run build` passed, with 289 tests across nine files. `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-ivory-octave.py` passed in offline Firefox 160.0.1. It ran 63 native pixel comparisons against Ivory, including all 21 neutral frames for each selected key and mixed depths. The UI check exercised intermediate press and release, a rapid reversal, held notes, disabled motion and a download during motion. The exported SVG reopened offline and rasterized pixel for pixel to the settled chord. `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-offline.py` passed for both existing standalone bundles. A loopback smoke check with `npm run dev:demo -- --strictPort --port 45173` served the new page and both TypeScript modules.
- Gold tint, additional notes and Front perspective remain later milestones. [Parity plan](docs/IVORY_INTEGRATION_PLAN.md)

## Realistic key travel prototype

- Added a gradient front face to the shared SVG scene for the built-in Realistic material. Its visible depth compresses to 30% on press and expands on release. It follows the layout's depth axis and honors existing animation controls. Programmatic state, markers, and hit bounds stay anchored. Static SVG shows the settled transform. A paint override still replaces the corresponding material finish. [Usage](README.md#skins-and-appearance)
- `npm run typecheck` and `npm run build` passed. `npm test` passed 276 of 280 tests, including both new orientation cases. The four existing pressed-color failures reproduced. `npm test -- tests/integration/mount.test.ts -t 'Realistic front faces|Realistic edge updates|reserves Realistic definitions'` passed all four selected tests. `npm run test:artifacts` passed all 15 checks when run with local process permissions.
- `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B /tmp/pianorealm-realistic-motion.QsJp2p/verify.py` passed in offline Firefox 160.0.1. The scratch fixture captured rest, mid-press, full press, and mid-release and verified chord independence, rapid reversal, vertical travel, stable hit bounds, and disabled and reduced motion.
- `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-offline.py` failed at the stale Classic pressed pixel on both builds. With only that expected RGB updated in the scratch fixture, both new standalone bundles passed the offline raster and lifecycle checks. The repository fixture and visual baselines retain the existing palette review.
- From the repository root, `npm --prefix packages/keyboard run dev:demo -- --strictPort` started Vite. A local Firefox 160.0.1 smoke test rendered the 25-, 25-, and 88-key previews and highlighted C major in all three with Realistic selected. [Launch instructions](../../README.md#run-the-keyboard-demo)
- The [playground review](#realistic-travel-at-playground-sizes) verified the travel effect at compact and full-keyboard sizes.

## Realistic travel at playground sizes

- In Firefox 160.0.1 at 956 and 500 CSS px window widths, reviewed C3–C5, the fixed-width 88-key sample, and A0–C8 fitted into the main preview. The fitted black-key travel was about 1.2 CSS px and was easy to miss. Deepened the bevels from 5.8% to 8% of white-key depth and from 7.5% to 12% of black-key depth.

| Playground view | White-key travel before → after | Black-key travel before → after |
| --- | --- | --- |
| Compact C3–C5 | 5.3–5.6 → 7.3–7.7 CSS px | 4.1–4.4 → 6.6–7.0 CSS px |
| Scrollable 88-key sample at 1040 CSS px | 4.05 → 5.60 CSS px | 3.17 → 5.05 CSS px |
| All 88 keys fitted into 392–414 CSS px | 1.5–1.6 → 2.1–2.2 CSS px | 1.2–1.3 → 1.9–2.0 CSS px |

- `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B /tmp/pianorealm-travel-review.Qf7Dm9/review.py before` and the same command with `after` passed. The local Vite playground fixture used E4 and F♯4, checked the midpoint of the default 120 ms press, and verified the release transition and return to rest in color-and-indicator and indicator-only modes. Reviewed screenshots from both window widths.
- `npm run typecheck` and `npm run build` passed. `npm test` passed 276 of 280 tests, including the updated horizontal and vertical front-face checks. The [pressed palette review](#pressed-palette-contrast-and-visual-baselines) resolved the four failures.

## Pressed palette contrast and visual baselines

- Restored Classic's warm brown `#85502b` and darkened Realistic's muted blue to `#406890`. The fills measure 6.60:1 and 5.83:1 against white, respectively, above the 4.5:1 target. The mounted/static suite now checks the pressed fill of both a white and a black key per skin. [Palette measurements](docs/RELEASE_READINESS.md#label-palette-measurements)
- `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B /tmp/pianorealm-pressed-colors.qwkxJS/verify-markers.py` passed in Firefox 160.0.1 offline. It sampled the rendered surface underneath the default circular markers with the SVG lighting applied. The minimum was 6.60:1 for Classic and 4.82:1 for Realistic across both key types and orientations.
- `npm run typecheck`, `npm test` (280 of 280), `npm run build`, and `npm run test:artifacts` (15 of 15) passed. `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-offline.py` passed for both standalone bundles.
- Ran `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-release.py --output /tmp/pianorealm-pressed-colors.qwkxJS/visual --update-baselines` in scratch. Reviewed both Realistic captures with the darker fill and deeper front bevels. The two original captures matched byte for byte. The follow-up run with `--output /tmp/pianorealm-pressed-colors.qwkxJS/recheck` and without the update flag matched all four baselines and passed the playground checks. [500 px capture](tests/artifacts/visual-baselines/firefox-realistic-500.png) · [956 px capture](tests/artifacts/visual-baselines/firefox-realistic-956.png)
- Reviewed the top-down baselines and Ivory’s aligned front preview. [Front perspective proposal](docs/IVORY_INTEGRATION_PLAN.md#front-perspective-proposal)

## Front perspective prototype

- The keyboard playground links to a dedicated C4–B4 page with Front perspective and Top-down previews. E4, F♯4, the F♯4–G4–A4 chord, and Release all control both views. Front perspective uses the existing Realistic paints and note layout with a fixed keyboard-centered projection, a 94% rear width, and a 58% display height. It uses a 120 ms ease-out animation for the projected front faces and snaps directly to the selected endpoint when motion is disabled or reduced. The shared SVG description also produces the scriptless download at the selected endpoint. [Playground source](demo/front-perspective.html)
- `npm run typecheck`, `npm test` (282 of 282), `npm run build`, and `npm run test:artifacts` (15 of 15) passed. The two prototype tests check painter order, projected intermediate travel, and mounted/exported scene parity.
- `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B /tmp/pianorealm-front-perspective.fNOMXo/verify-front.py` passed in Firefox 160.0.1 at 956 and 500 px. The browser verified intermediate presses and releases, rapid reversal, reduced motion, chord selection, and settled SVG downloads. The downloaded SVG reopened offline. `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-release.py --output /tmp/pianorealm-front-perspective.fNOMXo/top-down-recheck` matched all four top-down baselines and passed the existing playground checks.
- The prototype is scoped to the demo and horizontal C4–B4. Camera calibration, the public view option, projected hit testing, and Front perspective on other clients remain open. The next bounded task is to review the one-octave appearance and travel before deciding those contracts.

## Public Front perspective view

- Added `view: 'front-perspective'` and `setView()` for horizontal Realistic. View switches preserve pressed notes. The camera projects the shared scene and the mounted hit query reverses that projection, retaining half-open bounds and black-key precedence. Mounted travel uses the selected easing, duration, and reduced-motion preference. Static SVG writes the same settled face polygons, markers, and decoration clips. The playground exercises the public API for rendering, downloading, and click-to-note selection. [Usage](README.md#front-perspective) · [Decision](docs/decisions/0005-front-perspective-view.md)
- `npm run typecheck`, `npm test` (289 of 289), `npm run build`, and `npm run test:artifacts` (15 of 15) passed. Coverage includes rejected option combinations, held notes through view switches, intermediate travel and reversal, static/live parity with decorations, full and partial exports, and projected hit edges.
- `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B /tmp/pianorealm-front-api.GP05MR/verify-front.py` passed in Firefox 160.0.1. The 500 and 956 px playground checks verified press/release, reversal, reduced motion, and settled downloads. The export reopened offline. The public API also passed fitted and scrolled 88-key hit checks, blank corners, view changes, and a single black endpoint.
- `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-offline.py` passed for both standalone bundles. `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-release.py --output /tmp/pianorealm-front-api.GP05MR/top-down-recheck` matched all four top-down baselines and passed the playground checks. [Anki Desktop follow-up](#front-perspective-in-anki-desktop)

## Front perspective in Anki Desktop

- On 2026-11-28, ran official Anki Desktop 26.09.3 on Debian 13.8 x86-64 with QtWebEngine 6.11.2 / Chromium 140. The runner used a disposable offscreen profile with only loopback for the local media server. The release archive matched its published SHA-256. [Official release](https://github.com/ankitects/anki/releases/tag/26.09.3)
- In the reviewer, horizontal Realistic C4–B4 showed intermediate press and release frames for E4 and F♯4 with 240 ms linear timing. Projected screen points returned MIDI 61 at black-key overlap, MIDI 62 at the white key and excluded black edge, and `null` outside the silhouette. The same values held during travel. Mounted SVG matched the static export at the pressed endpoint.
- A card without keyboard scripts rendered the 280 × 116 static SVG from local media and inline. The image had a transparent outer corner and the expected blue pressed and pale unpressed pixels. The inline SVG displayed at the same size with 12 keys, two indicators, and the expected pressed fill.
- `npm run build` passed in a scratch copy. `python3 -B tests/anki/run.py --anki /tmp/pianorealm-anki-front/anki-26.9.3-linux-x86_64.tar/anki --report /tmp/pianorealm-anki-front/report.jsonl` passed the complete guide and Front perspective checks. `python3 -B -m unittest discover -s tests/anki` passed all four runner tests. The updated fixture also accounts for the shipped Realistic palette and additional valid gradient IDs.
- The next bounded compatibility task is to run the same reviewer checks on the next target Desktop platform. This run covers Debian and the stated Desktop release. Media sync and other platforms and versions remain unverified. [Compatibility matrix](docs/guides/anki-integration.md#compatibility-matrix)

## Playground pressed-color preview

- The playground offers **Skin defaults**, **Shared color**, and **Separate colors**. `AppearanceOptions.pressedWhite` and `pressedBlack` let callers override either key type independently in mounted keyboards, registered skins and static SVG. Shared `pressed` remains available, and the selected fill uses the existing pressed-mode and Realistic edge-lighting rules.
- `npm run typecheck && npm run build && npm test` passed type checking and all builds. Vitest passed 274 of 278 tests, including all four added cases. The pre-edit `npm run typecheck && npm test` run passed 270 of 274 tests and reported the same four failures. Two expectations still refer to Classic's earlier fill. The other two measure the committed Classic and Realistic pressed colors below the 4.5:1 threshold against white. The built-in palettes were preserved.
- The focused Firefox 160.0.1 playground check in `tests/artifacts/firefox-release.py` passed with local loopback. It verified shared and separate fills, resetting to the skin defaults, indicator mode, and independently colored keys in the generated static SVG. Full visual baselines were outside this check. `git diff --check` passed.
- The next bounded verification task is to review the Classic and Realistic pressed palettes against the existing contrast target before rerunning the full visual regression.

### Earlier shared-color picker

- **Override pressed color** enables a live picker for the pressed fill in all playground previews. The mounted and static snippets and SVG downloads carry the override. Clearing the checkbox restores the selected skin's default.
- `npm run typecheck` and `npm run build` passed. The Firefox 160.0.1 playground check in `tests/artifacts/firefox-release.py` passed when run directly with local loopback. It exercised live color updates, restoration of the skin default, and the generated static options. `npm test` passed 273 of 274 tests. The committed Realistic pressed palette (`#5582ad`) yields 4.05:1 against white, below the existing 4.5:1 test threshold. The earlier Realistic evidence below applies to its original palette.
- The next bounded verification task is to review the committed Realistic palette against the contrast target, then rerun the full test suite and visual regression.

## Realistic skin handoff

- Select `skin: 'realistic'` with the mounted or static API, or call `setSkin('realistic')` on an existing instance. The playground keeps the same range, dimensions and annotations when comparing skins. [Usage and overrides](README.md#skins-and-appearance)
- `src/skins/appearance.ts` defines immutable materials. The shared scene and SVG adapters add two scoped pitch-axis gradients and one optional edge rectangle per visible key. Depth gradients create a soft rear falloff and front bevels. The existing optional black-key filter supplies the contact shadow. Paint overrides retain precedence and the default pressed color keeps edge shading. The existing geometry, hit test, layer order and animation settings govern the new skin. The public change is the additional `BuiltInSkin` value.
- Inspected both Firefox captures. The compact comparison shows warm white keytops and charcoal keys with narrow reflections and defined front faces. At the narrow full-range size, separators and selection cues remain visible while bevels recede. The annotated partial-range captures show pressed and indicator-only treatments in both orientations. [Desktop capture](tests/artifacts/visual-baselines/firefox-realistic-956.png) · [Narrow capture](tests/artifacts/visual-baselines/firefox-realistic-500.png)

Commands ran from `packages/keyboard` on Debian 13.8 x86-64 with Node 24.22.1 and npm 11.19.1.

| Command | Observed result |
| --- | --- |
| `npm run typecheck && npm test && npm run build && npm run test:artifacts` before edits | Type checking, 270 tests and all builds passed. The artifact suite passed 14 of 15 checks. The nested npm pack produced empty stdout inside the sandbox, causing a JSON parse error in the packed-consumer check. |
| `npm run typecheck && npm test && npm run build` | Passed. 274 tests across eight files and all ESM and standalone bundles and declarations. Tests cover geometry and hit-test invariance, skin switches with off-range notes and annotations, atomic override rejection, local press updates and live/static parity. |
| `npm run test:artifacts` | All 15 checks passed with local process permissions, including the packed consumer. Realistic SVG checks cover C3–C5, A0–C8, a black-endpoint range and a single black key in both orientations, with local ID references and deterministic static output. |
| `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-release.py --output /tmp/pianorealm-realistic-visual` | Passed in Firefox 160.0.1 after adding and reviewing two Realistic baselines using the same command with `--update-baselines`. The original two baselines matched byte for byte. The 500 px playground run verified Realistic selection, annotations and SVG export. |
| `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-offline.py` | Both standalone bundles passed. This includes rasterizing a single vertical Realistic black key at 25 × 12 px with the shadow disabled. |
| `python3 -B -m unittest discover -s tests/anki` | Four runner tests passed. |
| `python3 -B tests/anki/run.py --anki /tmp/pianorealm-anki26/anki-26.9.3-linux-x86_64.tar/anki --report /tmp/pianorealm-realistic-anki.jsonl` | Passed on Anki Desktop 26.09.3, QtWebEngine 6.11.2 / Chromium 140. Verified two live orientations and isolated IDs in the reviewer, plus rasterized Realistic SVG with and without the filter in the offline profile. |
| `git diff --check` and `git status --short --untracked-files=all` from the repository root | Whitespace check passed. The pre-existing untracked package `.gitignore` was preserved. The two new PNGs are test baselines. |

The finish is vector-based and its scale detail depends on available pixels. The added geometry is presentation-only. The default A0–C8 export measured about 43 KB of raw SVG versus 28 KB for Classic, and Realistic adds up to 88 edge rectangles for that range. Render-time performance was not benchmarked. Representative default paint samples in Anki give contrast ratios of 17.78:1 for dark label paint over a white key, 13.35:1 for white label paint over a black key and 8.38:1 for white against the pressed blue. These ratios describe sampled paint pairs. Tiny labels, arbitrary overrides, assistive technologies, other browser engines and other Anki platforms remain unverified.

## Phase 10 handoff

- `src/skins/appearance.ts` adds Modern, Neon, Dark and High Contrast through the existing token pipeline, expanding `BuiltInSkin`. Modern has a 150 ms default transition. Neon uses a vivid fill in the default palette.
- `src/config/accessibility.ts`, the shared scene and both SVG adapters add the optional `AccessibilityOptions` record for labels, scoped literal descriptions and decorative mode. Defaults preserve the existing image name and display semantics. Existing state, geometry, event and lifecycle contracts still apply.
- `demo/` extends the existing demo with layout, sizing, selection, appearance, and motion controls. The preview produces mounted and static JavaScript snippets and exports the final scene through the public static API.
- The manifest limits the archive to production artifacts, the license, user-facing guides and changelog. The packed consumer compiles the README TypeScript example and renders in Node with browser globals blocked. The package remains private at `0.0.0`.
- The release audit checks every criterion in the specification and development plan, with default-palette contrast measurements, reproducible visual checks and a proposed version. [Release audit](docs/RELEASE_READINESS.md)

### Verification

Commands ran from `packages/keyboard` on Debian 13.8 x86-64 with Node 24.22.1, npm 11.19.1, TypeScript 5.9.3, Vite 7.3.8, Vitest 4.1.12 and Python 3.13.5.

| Command | Observed result |
| --- | --- |
| `npm run typecheck && npm test && npm run build && npm run test:artifacts` before Phase 10 edits | Passed. 263 tests in eight files, all three bundles and declarations, and 15 built-artifact checks. |
| `npm run typecheck && npm test && npm run build` | Passed. 270 tests in eight files. ESM, both classic scripts, sourcemaps and declarations emitted. |
| `npm run test:artifacts` | Passed all 15 checks. Installed a locally packed tarball offline, compiled the TypeScript consumer and README example, and verified DOM-free static output and classic-script load policies. |
| `npm pack --dry-run --json --offline --ignore-scripts --cache /tmp/pianorealm-phase10-pack/cache` | Inspected the package allowlist. The final artifact suite also checks the actual packed file list. |
| `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-release.py --output /tmp/pianorealm-phase10-visual` | Passed on Firefox 160.0.1. Both screenshots matched their reviewed baselines. Firefox verified computed roles and names, SVG descriptions, transformed hit tests and the playground controls, validation, generated static example and SVG download payloads. |
| `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-offline.py` | Both classic bundles passed in Firefox 160.0.1. Verified offline local media, reduced motion, fallback resizing, multiple instances, repeated mounting and static SVG rasterization. |
| `python3 -B -m unittest discover -s tests/anki` | Passed four runner tests. |
| `python3 tests/anki/run.py --anki /tmp/pianorealm-anki26/anki-26.9.3-linux-x86_64.tar/anki --report /tmp/pianorealm-phase10-anki.jsonl` | Passed on Anki Desktop 26.09.3, QtWebEngine 6.11.2 / Chromium 140. The clean-profile run checked card setup, review, remount, night mode, narrow sizing, scriptless rendering and diagnostics. |
| `cmp LICENSE ../../LICENSE` and `git diff --check` | Passed. The package license matches the root license. The pre-existing untracked package `.gitignore` was preserved. |

The sandbox restricted nested npm processes, Firefox loopback, and Anki's network namespace. The passing runs used the required local permissions. Screen readers, OS forced colors, browser engines outside the Firefox and Anki fixtures, Node 22 tooling, other Anki clients, and media sync remain unverified.

## Phase 9 handoff

- The public `PianoKeyboard.renderToSVG(options?: StaticKeyboardOptions)` in `src/public/PianoKeyboard.ts` shares configuration, pressed-note normalization, intrinsic layout, fixed viewport resolution, and the scene with mounted SVG. It uses built-in skins and inline appearance tokens, then serializes the final scene without browser APIs. The package root exports the options type. The serializer's explicit-prefix validation and per-copy default allocator continue to isolate definition IDs. [Static API and embedding](README.md#generate-static-svg)
- `vite.config.ts` builds `pianorealm-keyboard.esm.js` and separate `pianorealm-keyboard.umd.js` and `pianorealm-keyboard.umd.min.js` IIFEs. The classic-only installer in `src/standalone.ts` uses the manifest version and a stable own marker. It preserves namespace siblings and rejects conflicting bindings. The accepted ADR supersedes earlier Phase 0 wording that described the global and filenames as open. [Standalone policy](../../docs/decisions/0002-standalone-global-namespace.md)
- `tests/integration/mount.test.ts` compares the public SVG output to the mounted final state in both orientations after normalizing definition prefixes and excluding the namespace declaration and motion-scope attribute. `tests/artifacts/` checks the built distribution, parsed XML, accessible names and overlays, the isolated declaration consumer, global collisions, and Firefox lifecycle and offline rendering.
- The Anki developer guide covers note type and media setup, horizontal and vertical templates, a local card helper that disposes template-owned instances, theme selection, static SVG media, customization, and troubleshooting. The guide's Firefox fixture uses substituted note text and ordinary local browser script loading. [Anki guide and compatibility matrix](docs/guides/anki-integration.md)

### Verification

Run from `packages/keyboard` with Node 24.22.1, npm 11.19.1, TypeScript 5.9.3, Vitest 4.1.12, and Vite 7.3.8. The Firefox check uses Python 3.13.5.

| Command | Observed result |
| --- | --- |
| `npm run typecheck && npm test && npm run build` before edits | Passed. 263 tests across eight files verified the Phase 8 baseline, including events, hit testing, and extension cleanup. The ESM and declaration build passed. |
| `npm run typecheck && npm test && npm run build && npm run test:artifacts` | Exit 0. Typecheck passed, all 263 tests across eight files passed, and the build emitted all three named artifacts, sourcemaps and ESM declarations. All 15 artifact checks passed, including an isolated external ES2022-only declaration consumer and Node import/render with browser-global accessors that throw. |
| `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 tests/artifacts/firefox-offline.py` | Both classic artifacts passed in headless Firefox 160.0.1. Marionette used local loopback automation. Firefox loaded only fixture-local media with its network service offline and CSP blocking remote resources. Verified chord and theme updates, duplicate load, same-realm remount, separate instances, observer cleanup, hidden-host resize fallback, reduced motion, and rasterized static SVG. The default sandbox blocked the loopback socket. |
| `git diff --check` and `git status --short --untracked-files=all` from the repository root | Whitespace check passed. The pre-existing untracked `packages/keyboard/.gitignore` was preserved. Build artifacts are ignored. |

### Anki Desktop checklist

On 2026-11-22, the official Anki Desktop 26.09.3 client passed the checklist on Debian 13.8 x86-64. Its WebView reported QtWebEngine 6.11.2 and Chromium 140. A temporary profile add-on drove Anki's Cards preview and normal reviewer and inspected the live WebView. `unshare --map-root-user --net /tmp/pianorealm-anki26/run.sh` exited 0 and the local assertion log at `/tmp/pianorealm-anki26/report.jsonl` ended in `PASS`. The client ran offscreen with only the loopback interface and no external routes, so the client could serve local media during offline review. [Anki release](https://github.com/ankitects/anki/releases/tag/26.09.3)

| Check | Observed result |
| --- | --- |
| Media and preview | With the media in place, Anki's media checker reported 0 missing and 0 unused files. Preview showed one horizontal keyboard on the front and one vertical and one horizontal keyboard on the back, each marking MIDI 60, 64, and 67. |
| Review and lifecycle | The reviewer flipped and advanced from C4/E4/G4 to D4/F4/A4 in the same WebView realm. Leaving review, undoing the rating, and re-entering returned to the first chord. There was one SVG per host, and all Classic definition IDs were unique within the rendered card. |
| Theme and sizing | Light mode used Classic gradients. Night mode selected Minimal with the guide's pressed color and visible shape markers. The horizontal viewport resized from 300 × 100 to 210 × 100 on both sides. The vertical viewport stayed at its configured 92 × 276. |
| Static and diagnostics | The scriptless templates displayed the 240 × 80 media image with the expected pressed-key pixel and an inline SVG with three visible markers. Withholding the bundle and entering an invalid note separately produced the expected messages. Restoring the bundle restored preview rendering. |

The clean-profile developer walkthrough also passed on the same Desktop client. `npm ci && npm run build` succeeded in a disposable checkout with Node 24.22.1 and npm 11.19.1. After copying the generated media, `TMPDIR=/tmp/pianorealm-anki26/guide-check-tmp unshare --map-root-user --net /tmp/pianorealm-anki26/run-guide-check.sh` exited 0. Automation used the real Manage Note Types, Fields, Cards, and Add windows in an initially empty collection. Each sample note generated one card with the Back field empty. Review, the scriptless image question and text answer, inline SVG, and the customization example with note labels and three square markers all passed. With the template-only bundle deliberately removed, Check Media still reported no missing files and the preview showed the helper's missing-bundle message. The temporary run log at `/tmp/pianorealm-anki26/guide-check-report.jsonl` ended in `PASS`.

Media sync and other Anki clients, versions, and platforms remain unverified. Assistive technologies and the Node 22 development baseline remain untested in this phase. On 2026-11-22 the project owner accepted the verified Anki Desktop Linux coverage as sufficient for Phase 9. Windows and macOS Desktop, AnkiDroid, AnkiMobile, AnkiWeb, and media sync remain untested. [Compatibility matrix](docs/guides/anki-integration.md#compatibility-matrix)

The clean-profile walkthrough is reproducible from `tests/anki/`. From `packages/keyboard`, `npm run build && python3 tests/anki/run.py --anki /tmp/pianorealm-anki26/anki-26.9.3-linux-x86_64.tar/anki --report /tmp/pianorealm-repo-anki-results.jsonl` exited 0. The repository runner created its own temporary profile, used the guide's examples, and reported `PASS` on the same Anki Desktop and WebView versions. [Runner prerequisites and commands](docs/guides/anki-integration.md#run-the-clean-profile-desktop-test)

The runner cleanup review added timeouts to profile and SVG setup, process-group cleanup on exit and interruption, normal Anki profile shutdown on success, and separate reporting of launch errors and invalid or unwritable JSONL. The documented `npm ci`, `npm run build`, and `python3 tests/anki/run.py --anki <extracted anki> --report <results.jsonl>` sequence passed in two fresh local clones, first at `722bd4a` and again with the review fixes applied. Both used Anki Desktop 26.09.3 and QtWebEngine 6.11.2 on Debian 13.8. `python3 -B -m unittest discover -s tests/anki` passed four tests. A disposable launch fixture exited with status 23 and supplied malformed JSONL while the requested report path was a directory. The runner returned status 1, printed all three diagnostics, and removed its temporary profile.

## Phase 8 handoff

The [Phase 8 gate](prompts/01-implementation/phase-08-events-hit-testing-extensions.md#11-completion-gate) was reverified for handoff on 2026-11-22 at HEAD `012cf39` with the Phase 8 working-tree changes. Phase 7 is tracked in `00d4db0`. Resume with the full working tree, including the untracked `src/public/events.ts`. The pre-existing untracked package `.gitignore` is separate from Phase 8.

- **Events and extensions.** `src/public/PianoKeyboard.ts`, new `src/public/events.ts`, and `src/index.ts` expose `on()`, `use()`, and the event and extension types. Subscriptions observe frozen or primitive post-commit values, with deterministic transaction order and reentrancy guards. The callback error channel isolates listener, reporter, and cleanup failures. Extensions own setup rollback and use existing skin and overlay APIs. Teardown stops observation, runs active cleanups in reverse order, releases the mount, and delivers the teardown-start listener snapshot. [A-10](docs/decisions/0004-lifecycle-events-and-embedded-hosts.md)
- **Hit testing and viewport tracking.** `src/svg/mount.ts` inverts the mounted SVG screen transform from viewport CSS pixels and reports effective viewport changes through the controller. `src/geometry/hit-testing.ts` reuses coordinate validation and half-open key bounds with black-key precedence. Geometry fixtures retain their established values. [A-09](docs/decisions/0002-layout-sizing-and-hit-testing.md)
- **Tests and docs.** `tests/integration/mount.test.ts` covers payloads and order, no-ops, rejection, subscriptions, reentrancy, error reporting, isolation, observer resizes, both orientations, edge cases and extension teardown. The README documents the contracts and conceptual application composition. The package specification and architecture and the ecosystem documents now point to the accepted hit-test contract. The development plan records the gate. Public key bounds and custom overlay type registration remain deferred.

### Completion criteria

| Criterion | Handoff evidence |
| --- | --- |
| Typed public events | Package-root declarations export `KeyboardEventMap`. Tests verify immutable payloads, commit and delivery order, no-op and invalid updates, subscription changes, reentrant mutation rejection, error isolation and exactly-once destruction. |
| Geometry-backed public hit testing | Integration and geometry tests cover black precedence, half-open bounds, gaps, out-of-bounds points, both orientations, partial and single-key ranges, and fixed and container sizing. The Firefox fixture verifies the inverse screen mapping on actual SVG layout. |
| Extension lifecycle | Integration tests exercise setup through the public API, explicit disposal, extension-owned rollback, independent installs, subscription cleanup, reverse teardown and cleanup errors. The package-root consumer compiles with `KeyboardExtension`. |
| Regressions and package boundary | The full suite passed, including the Phase 2 geometry fixtures and Phase 7 scene and overlay regressions. The source and manifest review confirmed the keyboard remains visualization-only and retains zero runtime dependencies. |
| Documentation and build evidence | The README, specification, architecture and development plan agree with the implemented public contract. The rerun results below cover the package checks, emitted declarations and browser smoke. |

### Verification

Package commands ran from `packages/keyboard` with IntelliJ IDEA's Node 24.22.1 and npm 11.19.1 on `PATH`. Firefox and Git commands ran from the repository root.

| Command | Observed result |
| --- | --- |
| `npm run typecheck && npm test && npm run build` before edits | Passed. Vitest ran 249 tests across eight files. |
| `npm run typecheck && npm test && npm run build` rerun for this handoff | Exit 0. TypeScript 5.9.3 reported no diagnostics. Vitest 4.1.12 passed 263 tests across eight files. Vite 7.3.8 built the ESM bundle and sourcemap, and TypeScript emitted declarations. |
| `./node_modules/.bin/tsc --noEmit --strict --target ES2022 --lib ES2022,DOM --module NodeNext /tmp/pianorealm-phase8/consumer/browser.mts` | Passed against package-root declarations. The consumer checked event inference, readonly payloads, extension setup and invalid listener arguments. |
| `./node_modules/.bin/tsc --noEmit --strict --target ES2022 --lib ES2022 --module NodeNext /tmp/pianorealm-phase8/consumer/node.mts` and `node /tmp/pianorealm-phase8/consumer/runtime.mjs` | Passed. Node imported the built package without DOM globals and verified its four named runtime exports and the three new instance methods. |
| `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 /tmp/pianorealm-phase8/firefox-smoke.py packages/keyboard/dist/pianorealm-keyboard.esm.js 1` and the same command with argument `2` | Passed in headless Firefox 160.0.1 at device pixel ratios 1 and 2. Verified black precedence, exact half-open edges, letterboxing, padding, page and ancestor scroll, CSS translation/rotation/scaling, both orientations, observer resize, hidden recovery, singular transforms and fixed CSS sizing. Exercised the built ESM bundle. |
| `git diff --check` and `git status --short --untracked-files=all` | Whitespace check passed. Status showed only Phase 8 source, tests and documentation, plus the pre-existing package `.gitignore`. |

The browser and consumer checks were rerun against the handoff build. Their fixtures live under `/tmp/pianorealm-phase8` and are local to this environment. The Firefox driver requires local loopback access. Other browser engines, physical devices, and Anki clients remain unverified. `resized` reports keyboard-managed viewport dimensions before host CSS overrides. Hit testing uses the actual screen transform when queried, and unrelated host clipping and occlusion are outside the query contract.

## Phase 7 handoff

The [Phase 7 gate](prompts/01-implementation/phase-07-labels-indicators-overlays.md#7-phase-7-completion-gate) was reverified on 2026-11-22 at HEAD `6ce8d9a` with the Phase 7 working-tree changes. Phase 7 is now tracked in `00d4db0` and Phase 6 is tracked in `8418d1f`. The pre-existing untracked package `.gitignore` is unrelated.

- **Configuration and API.** New `src/config/decorations.ts` defines label, indicator, and overlay options. `normalize.ts`, `PianoKeyboard.ts`, and `index.ts` wire the settings into construction, `setOptions`, and `setKeyOverlays`. Per-note maps replace atomically, reject duplicate normalized MIDI notes, and retain valid off-range entries. The default remains pressed fill plus a white circle, with labels, highlights and overlays opt-in. [API and defaults](README.md#labels-highlights-and-overlays)
- **Scene and SVG.** New `src/scene/key-decorations.ts` resolves positions and the visible geometric face of each decorated key. `build-scene.ts`, `svg/attributes.ts`, `definitions.ts`, and new `svg/node.ts` supply shared descriptions to `dom-renderer.ts` and `serialize.ts`. The drawing orders white and black key bodies, highlight strips, upright labels, indicators, then overlays. The white clip subtracts black footprints. The DOM adapter preserves key bodies and equivalent per-note decoration groups during presentation changes. `mount.ts`, `motion.ts`, and `identifiers.ts` handle targeted pressed updates, fades and isolated clip IDs. [Layer order](ARCHITECTURE.md#73-stacking-and-overlays)
- **Validation and accessibility.** `skins/appearance.ts` exposes its existing paint and numeric validators internally and new `src/internal/xml-text.ts` shares XML character checks. Literal text is emitted as DOM text nodes or escaped SVG. The SVG remains a single named image and hides decorative subtrees from assistive technology. The README documents the geometry-based text floor, opt-in color-only mode and host text for meaningful annotations.
- **Tests and docs.** New `tests/unit/decorations.test.ts` and updated `tests/unit/config.test.ts` and `tests/integration/mount.test.ts` check notation, clips, tiny sizes, pressed modes, replacement, identity, atomic failures, ID isolation, XML text and parsed SVG parity. `README.md`, `ARCHITECTURE.md` and `DEVELOPMENT_PLAN.md` record the contract and phase completion. The existing demo passed regression checks.
- **Demo follow-up.** `demo/index.html`, `main.ts`, and `demo.css` add controls for label mode, C emphasis, pressed mode, indicator shape, and example annotations. The example uses the public API on all three mounts and shows a custom label, an independent highlight and all four overlay primitives. The README documents how to try them. [Development demo](README.md#development-demo)

### Completion criteria

| Criterion | Verified evidence |
| --- | --- |
| Labels and independent highlights | Unit tests check all label modes, C4/MIDI 60, notation, custom label precedence, C emphasis and explicit highlights. Off-range assignments reappear at their original MIDI identity. |
| Pressed modes and overlay replacement | Integration tests switch all three pressed modes on white and black keys while retaining the selection. They verify the four overlay primitives, per-note array order, whole-map replacement and clearing. |
| Layering, geometry and targeted updates | Unit tests cover fractional and tiny keys and black endpoints in both orientations. Integration tests verify that range-preserving updates reuse key bodies and equivalent decoration groups. Firefox checks pixels on either side of a white-key clip, marker contrast and upright label bounds. |
| Atomic validation and serialization | Unit tests reject invalid notes, dimensions, paints, event attributes and XML characters. Integration tests observe no DOM writes on rejected patches and compare parsed live and static output, including literal text and clip references. Pure generation runs without browser globals. |
| Accessibility, motion and lifecycle | Integration tests verify image naming, hidden decorative subtrees, cross-mount ID isolation, host ID collision avoidance and teardown. Firefox checks custom indicator opacity and live reduced-motion changes. |
| Package and documentation | The package checks below passed. The README and architecture describe the implemented options, replacement semantics, limits and layer order. The development plan records Phase 7 as complete. |

### Verification

Package commands ran from `packages/keyboard` with IntelliJ IDEA's Node 24.22.1 and npm 11.19.1 on `PATH`. The two standalone Firefox commands and Git checks ran from the repository root.

| Command | Observed result |
| --- | --- |
| `npm run typecheck && npm test && npm run build` before edits | Passed with 203 tests in 7 files. |
| `npm run typecheck && npm test && npm run build` rerun for this handoff | Exit 0. Typecheck emitted no diagnostics. Vitest 4.1.12 passed 249 tests across 8 files, including the existing geometry fixtures. Vite 7.3.8 built the ESM bundle and source map. TypeScript 5.9.3 emitted declarations. |
| `./node_modules/.bin/tsc --noEmit --strict --target ES2022 --lib ES2022 --module NodeNext /tmp/pianorealm-phase7/consumer/node.mts` and `./node_modules/.bin/tsc --noEmit --strict --target ES2022 --lib ES2022,DOM --module NodeNext /tmp/pianorealm-phase7/consumer/browser.mts` | Both reruns passed against the built package declarations. |
| `node --input-type=module` with inline assertions during Phase 7 implementation | Passed. Verified the four named runtime exports, default C4 normalization, `setKeyOverlays`, and the private serializer boundary. |
| `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 /tmp/pianorealm-phase7/firefox-smoke.py packages/keyboard/dist/pianorealm-keyboard.esm.js` | Rerun passed in headless Firefox 160.0.1. Checked rendered overlay clipping and marker contrast pixels in both orientations, upright label bounds, fractional narrow-host fitting, custom square opacity, live reduced motion, clip isolation and teardown. The standalone raster check used the mounted SVG snapshot. Pure serializer parity was checked in the automated tests. |
| `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 /tmp/pianorealm-phase6/firefox-smoke.py packages/keyboard/dist/pianorealm-keyboard.esm.js` | Passed during Phase 7 implementation in Firefox 160.0.1 for Phase 6 responsive sizing, default motion, isolation and teardown. |
| `python3 /tmp/pianorealm-phase6/demo/demo-smoke.py` | Passed during Phase 7 implementation in Firefox 160.0.1. Vite served the existing demo. The fixture checked all three mounts, controls, Classic rasterization, SVG downloads and narrow-host scrolling. |
| `npm run typecheck && npm test && npm run build` after the demo update | Exit 0. All 249 tests passed across eight files. Typecheck and the ESM and declaration build passed. |
| `python3 /tmp/pianorealm-phase7/demo/demo-smoke.py` | Passed in Firefox 160.0.1. Checked the annotation controls, retention through chord release and skin changes, and byte-identical annotated SVG downloads from all three mounts. The existing Classic raster and narrow-scroll checks also passed. |
| `git diff --check` and `git status --short --untracked-files=all` | Whitespace check passed. Changes are confined to the keyboard package. The pre-existing untracked package `.gitignore` was preserved. |

Browser and consumer fixtures are temporary files outside the repository. Browser checks used local loopback access. Text uses an intrinsic-size estimate and can still become small under container scaling. Assistive technologies, other browser engines, physical mobile devices and Anki clients remain untested for Phase 7. The initial overlay set covers circle, text, number and badge. Typed path commands remain outside this phase's initial primitives.

## Phase 6 handoff

The [Phase 6 completion gate](prompts/01-implementation/phase-06-responsive-sizing-animation.md#9-completion-gate) passed on HEAD `e0bb20a` with the local Phase 6 working-tree changes. Keep the working tree when resuming, including the new `src/config/animation.ts` and `src/svg/motion.ts` files. The pre-existing untracked package `.gitignore` is separate from Phase 6. This section records the Phase 6 checkpoint.

- `src/svg/mount.ts` batches ResizeObserver work to a single measurement per frame, drops floating-point noise, and cancels pending work during explicit resize, mode switches, and teardown. A hidden or zero-size host can recover with the same drawing. Without observation the constructor and explicit `resize()` measure the host. Fixed sizing uses explicit axes or the oriented intrinsic extent. Both modes retain the accepted centered contain and clipping rules. [A-04](docs/decisions/0002-layout-sizing-and-hit-testing.md) · [A-12](docs/decisions/0004-lifecycle-events-and-embedded-hosts.md)
- `src/public/PianoKeyboard.ts` and `src/svg/dom-renderer.ts` reuse key nodes for viewport, orientation and key-dimension updates with the same range. A range change replaces the ordered key layers and their MIDI lookup. Pressed notes, including off-range notes, skin and overrides survive resizing and orientation changes. Geometry and the private serializer retain their existing coordinate and final-state attribute contracts.
- `src/config/animation.ts`, `src/config/normalize.ts` and `src/index.ts` add the validated `animation` option and its public types. Minimal and custom skins default to 120 ms ease-out, and Classic defaults to 160 ms ease-in-out. Fields merge and reset under A-06. `src/svg/motion.ts` scopes mounted solid-fill and dot transitions to one instance, honors explicit off and zero duration, and uses CSS to respond to live motion-preference changes. Gradient-to-solid changes apply immediately. Static SVG carries the final fill and dot state with no stylesheet. [Motion API](README.md#pressed-key-motion)
- The unit and integration tests cover invalid patches, node reuse, observer coalescing and cancellation, fractional and tiny sizes, multiple mounted instances, and static parity after live updates. The demo adds **Animate highlights** while keeping its standalone SVG downloads.

### Completion criteria

| Criterion | Evidence |
| --- | --- |
| Sizing and geometry | Phase 2 geometry fixtures pass. Mount tests cover explicit and intrinsic fixed axes, custom key dimensions, partial ranges with black-key endpoints, both orientations, and independent container measurements. Firefox checked centered contain fit in both orientations and fixed/container mode changes. |
| Resize recovery and cost | Mount tests verify latest-size frame coalescing, equivalent-size no-ops, cancellation on explicit resize or mode switch, and safe stale callbacks. Firefox exercised tiny, fractional, hidden, and disconnected hosts and the explicit fallback without observation. |
| State, isolation, and teardown | Mount tests verify retained skin and appearance overrides, retained off-range notes, key identity, mount rollback, and removal of instance resources. The Firefox fixture checked a second instance during resize and teardown. |
| Motion and accessibility | Tests verify skin defaults, override merging and resets, and atomic rejection of unsafe or out-of-range options. Firefox verified interpolated solid fills, dot opacity, explicit motion-off, and live reduced-motion changes. The current fixed dot remains the pressed-state shape cue. |
| Shared scene and static output | Parsed SVG matches mounted final-state attributes, including after an orientation update. Firefox verified transition-free SVG serialization, byte-identical downloads for all three demo mounts, and standalone rasterization of the Classic horizontal example. |
| Package and handoff | The checks below passed. The development plan records Phase 6 as complete and identifies Phase 7 as the next milestone. |

### Verification

Commands ran from `packages/keyboard` with IntelliJ IDEA's Node 24.22.1 and npm 11.19.1 on `PATH`, except the Git checks ran from the repository root.

| Command | Observed result |
| --- | --- |
| `npm test && npm run typecheck && npm run build` before edits | Passed. Vitest 4.1.12 ran 188 tests across seven files. TypeScript and Vite built the ESM and declarations. |
| `npm test && npm run typecheck && npm run build` rerun for this handoff | Exit 0. Vitest 4.1.12 passed all 203 tests across seven files, including the Phase 2 geometry fixtures. TypeScript emitted no diagnostics. Vite 7.3.8 built `dist/pianorealm-keyboard.esm.js` and its source map, and TypeScript emitted declarations. |
| `./node_modules/.bin/tsc --noEmit --strict --target ES2022 --lib ES2022 --module NodeNext /tmp/pianorealm-phase6/consumer/node.mts` and `./node_modules/.bin/tsc --noEmit --strict --target ES2022 --lib ES2022,DOM --module NodeNext /tmp/pianorealm-phase6/consumer/browser.mts` | Passed against built declarations for Node without DOM types and for a browser consumer of the animation options. |
| `node --input-type=module` with inline assertions against the built package | Passed. Verified the four named runtime exports, C4 normalization, public instance methods, and private serializer boundary. |
| `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 /tmp/pianorealm-phase6/firefox-smoke.py dist/pianorealm-keyboard.esm.js` | Passed in headless Firefox 160.0.1. Verified a narrow padded host, fixed/container changes, centered black-endpoint fits in both orientations, fractional and subpixel observer sizing, hidden and detached recovery, explicit fallback, interpolated solid fill and dot opacity, live reduced-motion changes, CSS isolation and teardown. |
| `python3 /tmp/pianorealm-phase6/demo/demo-smoke.py` | Passed in headless Firefox 160.0.1. Verified all three Vite demo samples, the animation checkbox, skin and appearance controls, narrow fixed-mode scrolling, and all three standalone SVG downloads. |
| `git diff --check` and `git status --short --untracked-files=all` | Whitespace check passed. Changes are confined to the keyboard package. The pre-existing untracked package `.gitignore` was preserved. |

Both Firefox checks were rerun for this handoff using temporary fixtures and local loopback access. The built ESM and declaration checks above are from the Phase 6 implementation run. Other browsers, Anki clients, assistive technologies and physical mobile devices remain untested.

## Phase 5 handoff

The [Phase 5 prompt gate](prompts/01-implementation/phase-05-skins-appearance.md#7-phase-5-completion-gate) passed again at handoff on 2026-11-22. The verified snapshot is HEAD `9a836eb` plus the Phase 5 working-tree changes. Phase 4 is present in `81dc791`. All five pressed-note methods and targeted DOM updates passed the 157-test baseline before Phase 5 edits.

Keep the working tree when resuming. The new Phase 5 files are `src/skins/appearance.ts`, `src/svg/definitions.ts`, `src/svg/identifiers.ts` and `tests/unit/appearance.test.ts`. The pre-existing untracked package `.gitignore` is separate from Phase 5.

- `src/skins/appearance.ts` and `src/config/normalize.ts` validate and freeze paint, stroke, radius and shadow tokens. Resolution applies Minimal defaults, selected skin tokens and explicit overrides in that order. `undefined` resets optional configuration, including single appearance fields and the entire override record. Custom colors require contrast checks in the target host. [Configuration ADR](docs/decisions/0001-notes-configuration-and-state.md)
- `src/public/PianoKeyboard.ts` and `src/index.ts` add constructor skin and appearance options, `setSkin`, `setOptions`, `registerSkin` and their public types. Registered tokens are copied and scoped to one instance. Invalid patches preserve the prior appearance, SVG and pressed notes.
- `src/scene/build-scene.ts` and `src/svg/` share appearance, key-state fills, gradient and shadow definitions across mounted and serialized SVG. Appearance-only changes reuse layout, root, key bodies, dots and the current observer. State-only updates still address the affected visible keys. Live mounts reserve prefixes across module copies, check existing document IDs and release reservations on destroy. The private serializer accepts explicit validated prefixes for reproducible output, and generates separate default prefixes when definitions are present. [Shared scene ADR](docs/decisions/0003-scene-safe-svg-and-identifiers.md)
- `tests/unit/appearance.test.ts` and the updated configuration, scene and mount tests cover precedence, resets, validation, isolation, sizing transitions, retained state, targeted writes, cleanup and SVG parity for both orientations and black-key endpoints. The README and demo now cover the new public options.

### Completion criteria

| Criterion | Handoff evidence |
| --- | --- |
| Minimal and Classic across orientations, ranges and sizing modes | Mount tests exercise the default range, black-key endpoints, fixed and container sizing, and mode transitions. Firefox renders both skins on both C3–C5 orientations and the full A0–C8 demo. |
| Documented and validated customization | Appearance and mount tests cover immutable tokens, override precedence and resets, invalid values, and per-instance registration. The README documents accepted values and reset semantics. |
| Geometry, MIDI identity and logical state continuity | Mount tests compare node identities, bounds and MIDI order through repeated skin switches, verify off-range note retention, and assert writes only to the affected key fill and dot during a state-only update. |
| Shared SVG, isolated definitions and cleanup | Parsed Classic SVG matches the mounted drawing after prefix normalization in both orientations. Tests cover host ID collisions, separate module copies, repeatable explicit static prefixes, definition removal, and observer cleanup. Firefox verifies gradient and shadow pixels and byte-identical downloads. |
| Atomic updates and compatibility | Rejected mixed patches produce zero observed DOM mutations. Tests cover observer setup rollback, and package checks preserve existing APIs and build declarations. |
| Phase boundaries and handoff | Phase 5 assigned the remaining skins and contrast strategy to Phase 10. The Phase 5 handoff identified Phase 6 as the next milestone. |

### Verification

Package commands ran from `packages/keyboard` with Node 24.22.1 and npm 11.19.1 from the IntelliJ IDEA runtime.

| Command | Observed result |
| --- | --- |
| `npm run typecheck && npm test && npm run build` before edits | Passed. Vitest ran 157 tests across six files. Vite and TypeScript built the ESM bundle and declarations. |
| `npm run typecheck && npm test && npm run build` at handoff | Exit 0. TypeScript emitted no diagnostics. Vitest 4.1.12 passed 188 tests across seven files. Vite 7.3.8 and TypeScript built the ESM bundle, source map and declarations. |
| `./node_modules/.bin/tsc --noEmit --strict --target ES2022 --lib ES2022 --module NodeNext /tmp/pianorealm-phase5/consumer/node.mts` | Passed against the built declarations for a consumer without the DOM library. |
| `./node_modules/.bin/tsc --noEmit --strict --target ES2022 --lib ES2022,DOM --module NodeNext /tmp/pianorealm-phase5/consumer/browser.mts` | Passed for the new skin APIs and public types. |
| `node --input-type=module` with inline assertions against the built package | Passed. The four root runtime exports and all five pressed-note methods remained available. The three new instance methods were present and the serializer stayed private. |
| `python3 /tmp/pianorealm-phase5/demo-smoke.py` at handoff | Exit 0 in headless Firefox 160.0.1 with loopback access for Vite and Marionette. Verified skin switching, pressed highlights, controls, isolated paint references, visible gradient and shadow in the rasterized standalone SVG, and byte-identical Classic SVG downloads for all three demo fixtures. The script is a temporary fixture outside the repository. |
| `git diff --check` and `git status --short --untracked-files=all` from the repository root | Whitespace check passed. Phase 5 changes are confined to the keyboard package. The pre-existing untracked package `.gitignore` was preserved. |

## Phase 4 handoff

The [Phase 4 gate](DEVELOPMENT_PLAN.md#9-phase-4--programmatic-pressed-key-state) passed. The package root's existing `PianoKeyboard` class now provides `setPressedKeys`, `pressKey`, `releaseKey`, `clearPressedKeys`, and `getPressedKeys`. The README documents the array-only batch input, note normalization, ascending detached snapshots and visual-only behavior. Existing package exports and dependencies are unchanged.

The original handoff was verified on `main` at `81a78e2` with the Phase 4 changes in the working tree. The state module and its unit tests are now tracked in `81dc791`. The pre-existing package `.gitignore` remains untracked.

- `src/state/pressed-keys.ts` stores canonical MIDI notes independently of the displayed range and appearance. The controller validates and normalizes all batch entries before changing state. Names use the instance notation at ingestion. [A-02 and A-05](docs/decisions/0001-notes-configuration-and-state.md)
- The scene and live update path share Minimal's blue fill and fixed shape cue. The SVG adapters place one circle per visible key after the key body layers and hide each circle until its key is pressed. The circle fits inside the key's visible center strip, including with full-depth black keys. [Shared scene ADR](docs/decisions/0003-scene-safe-svg-and-identifiers.md) · [Accessibility and lifecycle ADR](docs/decisions/0004-lifecycle-events-and-embedded-hosts.md)
- An instance-local MIDI map lets state changes update only the changed keys' fill and dot visibility attributes. Off-range changes perform no DOM writes. Range and orientation rebuilds use the existing MIDI state, and resizing preserves it. The five state methods throw after destruction, and a new mount starts empty.
- Coverage in `tests/unit/pressed-keys.test.ts`, `tests/unit/scene.test.ts` and `tests/integration/mount.test.ts` verifies normalization, retained notes, atomic failures, changed attributes, stable node identity, per-instance isolation and parsed SVG parity. The demo includes C major, F♯ minor and clear buttons. The F♯ minor voicing (F♯3, A3, C♯4) fits all three displayed ranges and highlights both black and white keys.

### Completion criteria

| Criterion | Verified evidence |
| --- | --- |
| Five typed, validated and documented methods | The built declarations expose all five methods. Integration tests cover runtime validation, and the package README shows all five calls. |
| Canonical state, ordering and A-05 behavior | State and controller tests verify detached ascending snapshots, enharmonic deduplication, repeated-operation no-ops, atomic replacement and off-range retention. |
| Targeted SVG updates | Integration tests assert root and child identity and check that mutations affect only the changed keys' fill and dot visibility attributes. |
| Structural updates and sizing | Integration tests cover range changes, both orientations, viewport resize and zero-size recovery. |
| Isolation, rejection and lifecycle | Integration tests cover independent instances, rejected batches without writes, throws after destruction and an empty state on remount. |
| Shared scene and private serializer | Node tests verify DOM independence and visible intersection. Parsed output matches mounted key and indicator attributes in both orientations. |
| Package checks and project records | Typecheck, the full test suite and build passed again at handoff. The development plan records the verified gate. |

## Phase 4 verification

Package commands ran from `packages/keyboard` with Node 24.22.1 and npm 11.19.1 from the IntelliJ IDEA runtime. The default shell path did not contain npm.

| Command | Observed result |
| --- | --- |
| `npm run typecheck && npm test && npm run build` before edits | Passed. Vitest ran 148 tests across five files and Vite and TypeScript built the Phase 3 package. |
| `npm run typecheck` | Passed again at handoff with no TypeScript diagnostics. |
| `npm test` | Passed again at handoff with 157 tests across six files. |
| `npm run build` | Passed again at handoff. Vite emitted the ESM bundle and source map, and TypeScript emitted declarations. |
| `node --input-type=module` with inline assertions against the built package | Passed. Verified the five prototype methods, unchanged root exports, privacy of state and serializer paths, and demo exclusion from the production source map. |
| `./node_modules/.bin/tsc -p tsconfig.build.json --emitDeclarationOnly false --declaration false --outDir /tmp/pianorealm-phase4/emit`, then `node --input-type=module` with inline assertions | Passed. The temporary output was marked as ESM. In plain Node without DOM globals, the scene and serializer displayed only the two visible notes in a mixed visible/off-range selection and generated deterministic markup. |
| `python3 /tmp/pianorealm-phase4/demo-smoke.py` | Passed in headless Firefox 160.0.1 with loopback access for Vite and Marionette. Verified rendered C-major fills and dots in all three demo keyboards, clearing with stable roots, byte-identical highlighted SVG downloads, off-range press/hide/restore and orientation changes, and the narrow scrollable layout. The initial sandboxed invocation could not open a loopback socket. |
| `git diff --check` and `git status --short --untracked-files=all` from the repository root | Whitespace check passed. Changes are confined to the keyboard package. The pre-existing untracked package `.gitignore` was preserved. |

The F♯ minor demo update passed `npm run typecheck && npm test && npm run build` with 157 tests across six files. `python3 /tmp/pianorealm-f-sharp-minor/demo-smoke.py` passed in headless Firefox 160.0.1. It verified that F♯ minor replaced C major in all three keyboards, that clearing preserved the roots and that highlighted SVG downloads matched the mounted SVGs.

Firefox was the only real browser checked for Phase 4. Other browsers, assistive technologies and embedded hosts remain unverified for this feature.

## Phase 3 handoff

The Phase 3 implementation and handoff are recorded in `df1dc7b`.

### Implementation decisions

- `src/scene/build-scene.ts` combines the frozen Phase 2 layout with Minimal paint and a generated name. MIDI note numbers are stable scene identities. The scene carries layout bounds and draw order directly. `src/svg/attributes.ts` defines the supported attribute sets for the namespaced DOM adapter and private XML serializer. Solid paint and a direct `aria-label` require no ID references. [Shared scene ADR](docs/decisions/0003-scene-safe-svg-and-identifiers.md)
- The package root adds `PianoKeyboard`, `KeyboardOptions` and `Orientation`. The controller validates and derives structural replacements before committing them. The adapter uses centered uniform SVG fitting, measures container content size, and falls back to oriented intrinsic dimensions for omitted fixed axes. Its zero-footprint slot keeps container-mode SVG from contributing to the host's height. [Sizing ADR](docs/decisions/0002-layout-sizing-and-hit-testing.md)
- Each HTML host allows one live owner across library copies. The mounted adapter feature-detects `ResizeObserver` and also supports explicit `resize()`. Teardown removes the owned SVG and slot, disconnects observation and releases the host reservation. Repeated `destroy()` is safe, and the other instance methods throw after destruction. [Lifecycle ADR](docs/decisions/0004-lifecycle-events-and-embedded-hosts.md)

### Completion criteria

All eight criteria passed. [Phase 3 prompt](prompts/01-implementation/phase-03-shared-scene-svg-rendering.md#phase-3-completion-gate) · [Development plan](DEVELOPMENT_PLAN.md#8-phase-3--shared-scene-model-and-minimal-mounted-svg)

| Criterion | Evidence |
| --- | --- |
| Mount a Minimal keyboard in a caller-provided element | The DOM integration suite verifies namespaced SVG and the default 88-note mount. The Firefox smoke verified drawing, centered letterboxing and clipping in the caller's content box. |
| Match Phase 2 geometry, ordering and note identity | The scene suite compares all keys against Phase 2 for six ranges in both orientations. The DOM and parsed XML parity fixtures include a vertical black-endpoint range and a single black key. |
| Share a DOM-independent scene | The Node scene suite runs without `window` or `document`. Live SVG and parsed serialization agree on the root attributes and per-key geometry, paint, and MIDI order. |
| Verify range, orientation, resize and destroy | The integration suite covers range and orientation changes, fixed dimensions, container measurement, disconnected and zero-size recovery, and post-destroy errors. Firefox verified real observer recovery and reattachment. |
| Preserve state and isolate instances | Tests cover invalid and overflowing range updates, failed observer setup rollback, duplicate mounts, unrelated host content, independent instances and idempotent cleanup. Firefox confirmed host ownership across two library copies. |
| Produce safe and accessible SVG | Tests verify the image role and accessible name, absence of tab stops and generated IDs, XML attribute escaping, and rejection of invalid XML characters. |
| Execute scene, DOM, parity and regression tests | Vitest passed all 148 tests across five files. |
| Pass type checking and build, and record evidence | Both commands passed at handoff. Verification details and outstanding compatibility checks are recorded below. |

## Phase 3 verification

Commands ran from `packages/keyboard` with Node 24.22.1 and npm 11.19.1 unless a repository-root location is given.

| Command | Observed result |
| --- | --- |
| `npm run typecheck && npm test && npm run build` before edits | Passed. Vitest ran all 124 Phase 1–2 tests across three files. |
| `npm install --save-dev jsdom@26.1.0 @types/jsdom@21.1.7 --ignore-scripts --cache /tmp/pianorealm-npm-cache --fetch-retries=0 --fetch-timeout=8000` | Succeeded with registry access after sandbox DNS failed. The package-local dev dependencies support the declared Node 22.12 floor by their engine ranges. npm reported a transitive `whatwg-encoding` deprecation and zero audit findings. |
| `npm run typecheck` at handoff | Passed with no TypeScript diagnostics. |
| `npm test` at handoff | Passed all 148 tests across five files, including 24 Phase 3 tests and the 124 Phase 1–2 tests. |
| `npm run build` at handoff | Passed. Vite emitted the ESM bundle and source map, and TypeScript emitted declarations. |
| `node --input-type=module -e 'import { normalizeNote } from "@pianorealm/keyboard"; console.log(normalizeNote("C4"))'` at handoff | Printed `60` using the built ESM entry. |
| `node --input-type=module` with inline assertions | Passed. Node imported the built package without DOM globals, exposed the class and three note utilities, and rejected a serializer deep import. The pure serializer also ran under Vitest's Node environment. |
| `./node_modules/.bin/tsc --noEmit --strict --target ES2022 --lib ES2022 --module NodeNext "$consumer_dir/node.mts"` and `./node_modules/.bin/tsc --noEmit --strict --target ES2022 --lib ES2022,DOM --module NodeNext "$consumer_dir/browser.mts"` | Both passed against built declarations from temporary note-only and browser consumer files. |
| `python3 /tmp/pianorealm-phase3.a93ck6/firefox-smoke.py packages/keyboard/dist/pianorealm-keyboard.esm.js` from the repository root | Passed during Phase 3 implementation in headless Firefox 160.0.1 using a temporary local HTML fixture and Marionette. Verified a padded and bordered 100 × 100 content box, 34 px letterboxing in both orientations, black-key stacking, viewport clipping, fractional observer resize, zero-size and disconnected recovery, independent instances, cross-copy host ownership, and remount after repeated destruction. The README records a manual fit and lifecycle procedure. |
| `git diff --check`, `git status --short --untracked-files=all` from the repository root | Whitespace check passed. Status showed Phase 3 files, the root README update and the pre-existing untracked `packages/keyboard/.gitignore`. |

## Development demo

The separate `demo/` directory contains a Vite page with horizontal and vertical C3–C5 examples and a horizontal A0–C8 example. It imports `PianoKeyboard` from the public source entry point and uses fixed intrinsic sizing so the rendered SVG can be saved as-is. Each download uses the browser's `XMLSerializer` on the root SVG in the demo's own mount container. The production bundle and declarations still build from `src/`. [Run instructions](README.md#development-demo)

Checks ran from `packages/keyboard` with Node 24.22.1 and npm 11.19.1.

| Command | Observed result |
| --- | --- |
| `npm run typecheck && npm test && npm run build` | Passed. Type checking includes the demo, Vitest passed all 148 tests across five files, and Vite and TypeScript emitted the production ESM bundle, source map, and declarations. The source map and output inspection confirmed that demo files were excluded. |
| `npm run dev:demo -- --strictPort` | The sandbox denied the localhost bind. The browser smoke below started the same dev script with loopback access. |
| `python3 /tmp/pianorealm-demo.OsnVSS/smoke.py` | Passed. The temporary smoke script launched `npm run dev:demo -- --strictPort --port 44051` on loopback and opened `/demo/` in headless Firefox 160.0.1. All three keyboards rendered with the expected MIDI notes and viewBox. Browser clicks saved three standalone SVG files that matched their mounted roots byte for byte. At a 480 px viewport, the full keyboard scrolled within its card. |
| `git diff --check` from the repository root | Passed. |

Download prompts and rendering in other browsers, mobile devices, and embedded webviews remain untested.

## Phase 2 completion gate

- **Passed** — The geometry fixture suite verifies white slots, black seams, endpoint unions, full viewport depth, draw order, and vertical rotation. The all-ranges checks verify complete, unique notes with finite, nonnegative bounds at default sizing.
- **Passed** — The suite covers deterministic frozen results, fractional and extreme representable dimensions, invalid inputs, and half-open logical point lookup with black-key precedence. The plain Node invocation and root export check verified DOM independence and package privacy.
- **Passed** — All package checks passed on the handoff checkout, including the Phase 1 regression suite. Phase 2 was complete at handoff. [Phase 2 gate](DEVELOPMENT_PLAN.md#7-phase-2--deterministic-keyboard-geometry)

## Phase 2 verification

For the 2026-11-21 handoff, the package checks and Node smoke assertions were rerun from `packages/keyboard` with the IntelliJ IDEA Node 24.22.1 runtime and npm 11.19.1 on `PATH`.

| Command | Observed result |
| --- | --- |
| `npm run typecheck`, `npm test`, `npm run build` before edits | All passed. Vitest ran 65 tests across two Phase 1 files. |
| `npm run typecheck` | Passed. |
| `npm test` | All 124 tests passed across three files. `tests/unit/geometry.test.ts` covers all nine approved horizontal viewports and their vertical rotations, all 8,256 inclusive MIDI ranges in both orientations at default sizing, fractional and extreme dimensions, validation, freezing, and logical point lookup. |
| `npm run build` | Passed. Vite produced the ESM bundle and source map, and TypeScript emitted declarations. |
| `./node_modules/.bin/tsc -p tsconfig.build.json --emitDeclarationOnly false --declaration false --outDir "$geometry_smoke_dir"`, then `node --input-type=module - "$geometry_smoke_dir"` with inline assertions | Passed. In plain Node without `window` or `document`, verified the vertical 100 × 32 black-endpoint fixture and two point queries against the temporary JS emit. Verified the built ESM package exposes only the three Phase 1 functions and rejects a geometry deep import. Confirmed the point-query precision limit below. |
| `node --input-type=module -e 'import { normalizeNote } from "@pianorealm/keyboard"; console.log(normalizeNote("C4"))'` | Printed `60` using the built package. |
| `git diff --check`, `git status --short --untracked-files=all` from the repository root | Whitespace check passed. Status showed Phase 2 source and tests, handoff documentation, and the pre-existing keyboard `.gitignore`. |

## Phase 1 verification (historical)

Package commands ran from `packages/keyboard` with Node 24.22.1 and npm 11.19.1. The resolved tools were TypeScript 5.9.3, Vite 7.3.8, and Vitest 4.1.12.

| Command | Observed result |
| --- | --- |
| `npm ci --offline --cache /tmp/pianorealm-npm-cache` | Failed in the sandbox with `EPERM` when the esbuild postinstall tried to spawn its binary. |
| `npm ci --offline --ignore-scripts --cache /tmp/pianorealm-npm-cache` | Succeeded from the populated cache and installed 44 packages. The earlier registry-backed `npm ci --cache /tmp/pianorealm-npm-cache` also succeeded and reported an esbuild postinstall allow-list warning. |
| `npm run typecheck` | Passed. |
| `npm test` | Passed all 65 tests in two files, including the accepted Phase 1 note, range, and atomic patch fixtures. |
| `npm run build` | Passed. Emitted `dist/pianorealm-keyboard.esm.js`, its source map, and TypeScript declarations. |
| `node --input-type=module` with an inline smoke test | Imported the built package by name without `window` or `document`, confirmed the three runtime exports and verified that deep imports are blocked, and checked representative note operations. The README smoke command printed `60`. |
| `./node_modules/.bin/tsc --noEmit --strict --target ES2022 --lib ES2022 --module NodeNext "$consumer"` | Passed for a temporary `.mts` file importing all public values and types from the built package and checking that private imports produce errors. |

From the repository root, `git diff --check` passed and `git status --short --untracked-files=all` showed only the Phase 1 changes and handoff documentation. `node_modules/`, `dist/`, coverage output, and IDE files are ignored.

## Known limitations and remaining work

- The sandbox can block the esbuild install script. The offline retry used the existing npm cache and the installed native binary worked for both Vitest and Vite. This checkout also needed the IDE-provided Node runtime added to `PATH`.
- Geometry throws `RangeError` when individually finite sizing values would make the selected range's intrinsic extent overflow. Fractional coordinates use floating-point precision. A rotated edge that rounds beyond the viewport moves inward by one floating-point step. Integer fixture coordinates are exact. With an extreme width ratio, a key's far edge can round to its start, leaving no hittable interval even though the key record retains a positive width. The Node probe reproduced this for C4–C♯4 with a black-key width of `Number.EPSILON`.
- Phase 3 browser evidence covers the headless Firefox fixture. Other browsers and webviews, screen-reader behavior, the Node 22 development baseline, and Anki clients remain untested. The temporary Firefox fixture is outside the repository. The README includes a repeatable manual fitting and lifecycle check.
- Firefox 160.0.1 was the only real browser checked for Phases 5 and 6. The Phase 6 smoke adds browser evidence for mode switching. Observer setup rollback is covered by DOM integration tests. Other browsers, assistive technologies and Anki clients remain unverified.
- Classic gradient-to-solid changes apply immediately. Hosts without ResizeObserver need explicit `resize()` after layout changes. Hosts without the reduced-motion CSS feature show the stable final state.
- Anki Desktop Linux has one verified client version. Additional clients and media sync remain unverified. CommonJS, optional public key bounds, and registration of custom overlay types remain deferred under the existing API scope.

## Next task

Review the proposed `1.0.0` version and release metadata. With approval, build the candidate from an identified source revision and rerun the release checklist. Repeat the Anki checklist on additional clients as environments become available. [Anki test checklist](docs/guides/anki-integration.md#test-on-each-client)
