# Ivory Top-down performance history

The performance work followed the verified A0–C8 study. Its target was to shorten frame work and on-demand export while preserving Ivory’s native painter order, fractional Canvas fit, photographed hits and offline SVG content. The implementation history records how the initial two-key study reached this design. The ADRs record the presentation and export constraints that apply when repeating an optimization. [Implementation history](IVORY_IMPLEMENTATION_HISTORY.md) · [Presentation ADR](decisions/0006-ivory-top-down-presentation.md) · [Export ADR](decisions/0008-ivory-on-demand-offline-svg.md)

The early one-octave experiments identified a cost before the full-range benchmark existed. The layered SVG showed four press and six release image updates in one ordinary headless run. The single-image SVG trial showed three and four in its observed run, with an intermediate PNG encode for each changed frame pair. The Canvas presenter removed that encode from live motion. These update counts are observations from individual runs. [Layered SVG evidence](../PROJECT_STATE.md#shared-svg-ivory-study) · [Single-image evidence](../PROJECT_STATE.md#single-image-ivory-composite)

## Measurement method

- Use the same local assets and fitted scene for each comparison. Headless Chrome 158.0.8127.88 and Firefox 160.0.1 used a 759.5 CSS px A0–C8 view, with backing stores of 759 × 52 at DPR 1 and 1519 × 105 at DPR 2. The native composite is 10,868 × 750. Browser runs were sequential for timing comparisons. [Benchmark instrument](../tests/artifacts/ivory-benchmark.js) · [Chrome runner](../tests/artifacts/chrome-ivory-octave.mjs) · [Firefox runner](../tests/artifacts/firefox-ivory-octave.py)
- Compare a single E4, an 11-note spread chord including endpoints and seams, and all 88 keys pressed and released together. The dense pass added a fourth workload pressing and releasing the 88 notes in four batches with 20 ms waits. Batch membership varies by pitch across octaves, producing different depth vectors in the same nominal frame. Each workload reports six measured press/release cycles after warm-up.
- **Frame work** is elapsed time inside an animation callback that paints. **Blit time** is time in its final Canvas `drawImage()` call. **Update interval** is elapsed browser frame timestamp between painted callbacks within a transition. These separately sampled measures describe synchronous work and update cadence in the tested browsers. The benchmark also reports how many update intervals exceeded 25 ms, a threshold between one and two nominal 60 Hz refresh periods.
- **Export click time** measures how long the download handler occupies the caller. **Export ready time** ends when the SVG is ready for download. The harness records PNG encoding, SVG serialization and output bytes separately. It measures five downloads per held selection after warm-up. A separate parity fixture exercises export during travel.
- Run the deterministic pixel and hit fixture and the browser screenshot checks after choosing a candidate. A matching Canvas backing raster and a matching screenshot are separate checks. The benchmark skips this verification so that screenshot capture and pixel reads stay outside the measured animation. [Verification method](IVORY_IMPLEMENTATION_HISTORY.md#verification-and-current-scope)

Run from `packages/keyboard` with the local Ivory assets available in the checkout.

```sh
node tests/artifacts/chrome-ivory-octave.mjs --benchmark
MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 python3 -B tests/artifacts/firefox-ivory-octave.py --benchmark
```

The tables below record observed runs in milliseconds. Each pass has its own baseline. For example, Chrome’s staggered p95 was about 33 ms at the end of one pass and 50 ms in the fresh baseline for the next. Treat individual runs, especially small differences, as local observations. GPU presentation timing and actual process memory remain unmeasured. Storage estimates use four bytes per RGBA pixel.

## 1. Full-range composition and export

The original full-range compositor restored the 10,868 × 750 native image on each changed frame, including single-key motion. Restricting repaint to octave bands whose depth vectors changed reduced single-key frame work from 8.9–11 ms to 2.4–3 ms at p95. Drawing a white face directly when its cap casts no contact shadow also reduced scratch work. The one final fit draw remained in place. Moving all 88 notes together still required most bands and typically produced updates about 33 ms apart after this pass.

The synchronous `toDataURL()` call dominated the first export click measurement. The handler switched to `toBlob()` and began capturing the selection and annotations before encoding. A Unicode-aware XML character check also replaced the per-code-point loop for large attribute values while retaining the existing invalid-character and surrogate checks. In the observed runs SVG serialization fell from roughly 47–50 ms to 4–5 ms in Chrome, and from 25–33 ms to 15–19 ms in Firefox. PNG encoding remained the largest component of export ready time. [Artwork compositor](../src/ivory/artwork.ts) · [Download handler](../demo/ivory-octave.ts) · [XML validation](../src/internal/xml-text.ts)

| Browser and DPR | Simultaneous 88 work p95 | All-88 export click median | All-88 export ready median |
| --- | ---: | ---: | ---: |
| Chrome 1 | 54.8 → 38.1 | 269.4 → 0.1 | 269.4 → 158.8 |
| Chrome 2 | 55.2 → 35.9 | 271.6 → 0.1 | 271.7 → 162.1 |
| Firefox 1 | 36 → 34 | 142 → 9 | 142 → 103 |
| Firefox 2 | 37 → 32 | 136 → 9 | 136 → 103 |

For the two tested chords, Chrome’s SVGs went from about 8.57–8.98 MB to 6.08–6.55 MB after the encoder change. Firefox’s SVGs stayed at 3.02–3.87 MB. File sizes include the embedded PNG and the SVG. [Full-range measurements](../PROJECT_STATE.md#ivory-full-range-performance)

## 2. Simultaneous dense motion

When complete octaves had identical per-note depths, rendering them once into shared scratch and copying the result saved repeated cavity, face and cap work. Both browsers’ simultaneous median update intervals fell from about 33 ms to roughly 17 ms. The staggered workload kept a median of about 33 ms because its octave patterns differ. A software-backed resting octave saved some restoration work, and a backdrop with all the octave’s cavities exposed could serve any fully active octave regardless of the exact depths of its moving notes. Painter order and relative-depth shadows still applied to the faces and caps. Across the backdrop and reuse paths, the implementation added up to three octave-sized buffers, about 12.6 MiB of raw RGBA storage.

The first octave-sharing trial measured 13.5–18 ms of simultaneous p95 work and 34–40.4 ms in the staggered workload. The follow-up tried precomposed resting artwork together with Canvas context changes. The last trial added the exposed-cavity backdrop and recorded the lower staggered work below. The benchmark compared whole variants, so the contribution of individual context flags remains unmeasured.

| Browser and DPR | Simultaneous 88 work p95 | Staggered 88 work p95 |
| --- | ---: | ---: |
| Chrome 1 | 32.2 → 14.3 | 40.4 → 33.0 |
| Chrome 2 | 39.8 → 15.6 | 37.6 → 33.3 |
| Firefox 1 | 34 → 16 | 37 → 31 |
| Firefox 2 | 32 → 17 | 33 → 30 |

The dense tests verified both equal-depth and staggered travel, seams and endpoint hits, and an export of the all-key selection while the display returned to rest. [Dense-motion measurements and parity](../PROJECT_STATE.md#ivory-dense-88-key-animation)

## 3. Staggered motion and dirty columns

The octave optimization leaves room for reuse within a band. In a complete octave with a distinct depth vector, repaint white-key columns using the white key and its neighboring cap depths. Reuse identical column tops across octaves and clip cap slices at integer boundaries so their neighboring halves keep the same native pixels. White pixels below the cap and contact-shadow extent depend only on the white depth. Preserving those rows on cap-only motion was the consequential change in this pass.

- **Whole-column trial.** It brought Firefox’s median staggered interval to about 17 ms. Chrome stayed near 33 ms and staggered frame work at p95 was 34.1–34.6 ms, compared with 32.8–33.2 ms in that baseline.
- **Software-backed fitted Canvas trial.** Forcing the visible Canvas onto the software path left Chrome’s median near 33 ms and measured 35.6–37.1 ms of p95 work. The study returned to the original display context.
- **Shorter shadow scratch, then split columns vertically.** Limiting scratch work to the upper shadow area saved some work. Repainting the lower rows independently of the caps brought both browsers to about 17 ms median update intervals. The final p95 update intervals were still about 33 ms.

| Browser and DPR | Staggered median update interval | Staggered work p95 |
| --- | ---: | ---: |
| Chrome 1 | 33.3 → 16.8 | 32.8 → 29.3 |
| Chrome 2 | 33.3 → 16.7 | 33.2 → 29.4 |
| Firefox 1 | 33.22 → 17.10 | 30 → 25 |
| Firefox 2 | 33.20 → 17.12 | 29 → 27 |

The extra column scratch represented about 0.38 MiB of raw pixels. The regression suite added moving black caps over held whites, a hit sweep during that motion and an offline export while the live selection released. [Staggered measurements and verification](../PROJECT_STATE.md#ivory-staggered-88-key-animation)

## 4. Tail latency and reusable poses

A fresh baseline measured Chrome’s staggered p95 update interval at 50 ms and Firefox’s at about 33.5 ms. Chrome’s local CDP graphics report showed software Canvas rasterization and compositing. A CPU sampling profile of the DPR 1 benchmark ranked the fitted `drawImage` work, the compositor, atlas draws and white painting among the hot functions.

| Trial in order | Observation and disposition |
| --- | --- |
| **Cache 128 complete column tops across frames** | Chrome’s p95 interval reached 33.4–33.5 ms. Firefox stayed near 33.7 ms, with 29–30 ms of p95 work. The worst-case tile storage was about 48 MiB. The cache was dropped in favor of reuse with fewer dependencies. |
| **Split column tops around individual caps** | This made more regions independent. Chrome’s p95 frame work rose to 36.6–36.8 ms, above its 34.2–34.8 ms baseline. Firefox measured 26 ms of p95 work while its interval remained near 33.7 ms. The extra work in Chrome and limited cadence benefit in Firefox led to dropping the split. |
| **Bake full opaque white poses** | Reusing cavity and white work lowered p95 frame work to 26.5–26.8 ms in Chrome and 23–24 ms in Firefox. Update intervals stayed near 33 ms. The full-height sheet added about 84 MiB of raw storage, which motivated a narrower baked region. |
| **Bake the lower rows and cavity masks, then crop contact shadows** | P95 frame work was about 29 ms in Chrome and 25 ms in Firefox. The Chrome spread export changed from 6,552,617 to 6,560,505 bytes. The trial was dropped before full parity verification. A pixel comparison would be needed to identify any visual difference and its cause. |
| **Clip native paint to candidate fitted sampling rows** | The trial improved some DPR 1 work measurements, while Chrome at DPR 2 still had a 50 ms p95 interval and 36 ms p95 work. The rows depended on a browser sampling assumption. The trial was dropped and the full native composite remains the verified presentation input. |
| **Use native-size `ImageBitmap` frames and bake only lower white rows** | Firefox’s p95 frame work reached 17 ms at both DPRs. Firefox DPR 2 measured a 17.5 ms p95 interval. Chrome’s p95 interval was 33.4 ms. Both browsers produced the baseline SVG sizes. The lower sheet adds about 31.7 MiB of raw storage. This supplies the retained bitmap and lower-pose path. |
| **Reuse contact gradients and try an opaque display Canvas** | The benchmark looked promising, and the fitted backing pixels passed. Chrome’s rest screenshot at DPR 1 differed in 26,522 pixels with a maximum channel delta of 16. Restoring the original display context removed the screenshot difference. The final run retains gradient reuse, cropped source bitmaps and the lower-pose sheet. |

| Browser and DPR | Staggered update interval p95 | Staggered work p95 | All-88 SVG ready median | Final intervals over 25 ms |
| --- | ---: | ---: | ---: | ---: |
| Chrome 1 | 50.0 → 33.4 | 34.2 → 23.0 | 177.5 → 173.3 | 36 / 95 |
| Chrome 2 | 50.0 → 33.4 | 34.8 → 23.0 | 171.7 → 172.4 | 30 / 102 |
| Firefox 1 | 33.54 → 33.44 | 28 → 17 | 112 → 115 | 13 / 108 |
| Firefox 2 | 33.78 → 17.30 | 27 → 16 | 107 → 114 | 2 / 120 |

The final median was near 16.7 ms in all four configurations. Against the preceding pass, the strongest p95 interval gain was Firefox at DPR 2. Against the noisier fresh baseline, Chrome also halved its median interval and reduced p95 frame work at both DPRs. The final Chrome blit took 8.7–9.0 ms at p95. The final pixel, screenshot, hit and offline export suites passed for both browsers at both DPRs. [Final timings and checks](../PROJECT_STATE.md#ivory-staggered-update-latency)

## Remaining opportunities

- Measure why the Chrome native-to-fitted draw takes longer on busy updates. Pair per-frame traces of the native compositor and the final draw, and repeat on a GPU-backed browser before generalizing the software Canvas findings. Firefox DPR 1 also needs enough headroom in the slowest frames to keep the p95 interval within one refresh.
- Track cold preparation, decoded memory, and repeated range changes alongside warm motion. About 32 MiB for the latest lower sheet is an allocation estimate. The actual browser footprint and the budget for an embedded host remain open. A future atlas reduction should preserve integer-coordinate artwork and the same whole-image sampling, and justify its memory and frame-time trade-off with measurements.
- Keep the final artwork, backing raster, browser screenshot, hit sweep and offline file comparisons in the experiment loop. The layered SVG and opaque Canvas trials showed that a passing check at one stage can leave a difference at the next stage. Before attributing latency changes to a new compositor, collect a fresh baseline and repeat the same workload and fit.
- Treat direct fractional SVG sampling, production asset rights and distribution, and textured Front perspective as separate questions. The verified offline export comparison uses the same Canvas sampling as Ivory. [Presentation decision](decisions/0006-ivory-top-down-presentation.md) · [Production plan](IVORY_INTEGRATION_PLAN.md)

## F♯4 and G4 SVG prototype

The two original atlases total **2,191,055 bytes**. The 42 generated SVG documents total **237,535 bytes** together, or **24,268–24,822 bytes** when gzipped as one stream with the browsers’ compressors. The raw SVG markup is 89.2% smaller than the PNG files. The gzipped stream is about 99% smaller. The demo generates the markup locally. The authored TypeScript module is 14,685 bytes, including the E4 study and shared drawing code.

The isolated SVG branch requested 9,855,483 PNG body bytes across 17 files, compared with 12,046,538 bytes across 19 in the PNG branch. The SVG branch saves 18.2% of those PNG body bytes and still needs the resting bed, cavities, and other keys. The side-by-side page requests both original atlases for the reference column and shares the other PNG requests. The shipped asset bundle still includes the full PNG set. The first SVG preparation path encoded three temporary PNGs that totaled 2,575,978 bytes in Chrome and 1,623,903 in Firefox. They stayed local to the page. The two replacement atlases have the same decoded dimensions as the originals, equivalent to about 17.1 MiB of RGBA pixels before any browser-specific overhead or temporary copies.

The scratch benchmark ran the two branches in isolation and reused the study’s actual asset generator, 21 poses, shared compositor, and 4.7-second staggered press and release. G♯4 followed G4 in both branches. The fitted width was 576.5 CSS px, yielding 576 × 295 and 1153 × 591 backing stores at DPR 1 and 2. Chrome 158.0.8127.88 ran first and Firefox 161.0 followed. Each configuration used five loopback preparations with the PNG fetch cache bypassed, then one playback warm-up and three measured cycles. Readiness runs from the first asset request through the first populated canvas in a running browser. Playback timing covers synchronous work to compose and submit a changed pose and the Canvas draw call within that work. Frame intervals come from animation timestamps during active motion.

| Browser and DPR | Ready median, PNG → SVG | SVG synthesis median | Update work p95, PNG → SVG | Fit draw p95, PNG → SVG |
| --- | ---: | ---: | ---: | ---: |
| Chrome 1 | 476.1 → 785.5 ms | 289.5 ms | 4.3 → 4.2 ms | 3.6 → 3.4 ms |
| Chrome 2 | 506.1 → 805.9 ms | 297.6 ms | 4.3 → 4.2 ms | 3.6 → 3.4 ms |
| Firefox 1 | 121 → 348 ms | 234 ms | 5 → 5 ms | 1 → 1 ms |
| Firefox 2 | 123 → 356 ms | 243 ms | 7 → 7 ms | 4 → 4 ms |

Both branches submitted 81 changed poses per cycle. Active update intervals were about 50 ms at p50 and 67 ms at p95 in every configuration. The slow comparison timeline and quantized pose changes determine these intervals. SVG synthesis added 234–298 ms before the existing loader could start. The three PNG encoding calls accounted for 58–94 ms of median elapsed time inside synthesis. After preparation, both branches draw raster atlases through the same compositor and display path, with no meaningful playback difference observed. [Two-key study](IVORY_INTEGRATION_PLAN.md#vectorizing-bundled-ivory)

### Direct-canvas preparation

The local demo now passes the two generated atlases and resting-bed canvas to the private Ivory loader. The comparison repeated the previous timing protocol on the same Chrome and Firefox versions, with the original PNGs, the SVG-to-PNG round trip, and the direct-canvas path measured separately. Both SVG paths fetched 9,855,483 PNG bytes and synthesized all 42 poses.

| Browser and DPR | Median ready time, PNG / round trip / direct | p95 update work, PNG / round trip / direct | p95 fit draw, PNG / round trip / direct |
| --- | ---: | ---: | ---: |
| Chrome 1 | 467.6 / 776.0 / 597.2 ms | 3.9 / 4.2 / 4.0 ms | 3.4 / 3.5 / 3.4 ms |
| Chrome 2 | 493.8 / 797.8 / 594.9 ms | 4.2 / 4.3 / 3.7 ms | 3.4 / 3.7 / 3.0 ms |
| Firefox 1 | 119 / 332 / 287 ms | 5 / 5 / 5 ms | 1 / 2 / 1 ms |
| Firefox 2 | 134 / 327 / 266 ms | 7 / 7 / 7 ms | 4 / 4 / 4 ms |

Direct canvases saved 45–203 ms versus the round trip. All configurations submitted 81 changed poses per cycle, with active p95 intervals of about 67 ms. In each browser, an independent native comparison found zero differing channels across 42 equal and staggered pose pairs and zero differing hits across all 1,098,000 native octave coordinates.

Memory was sampled separately at DPR 2, with three fresh headless browser processes per mode. A host-side sampler summed the browser process tree’s resident set size every 20 ms, starting with an idle baseline after the page loaded. Each entry is the median across runs of the sampled peak minus that run’s idle median, in MiB. RSS can count shared pages more than once. These numbers include browser overhead and can miss shorter peaks between samples.

| Browser | Preparation, PNG / round trip / direct | Playback, PNG / round trip / direct |
| --- | ---: | ---: |
| Chrome | 251 / 302 / 259 MiB | 273 / 326 / 276 MiB |
| Firefox | 131 / 222 / 183 MiB | 311 / 340 / 361 MiB |

Direct canvases lowered sampled preparation memory in both browsers. Playback memory fell in Chrome. Firefox playback samples varied widely across fresh processes and showed no consistent reduction. A measured preparation gap of 101–168 ms remains versus the original PNGs. Before expanding the asset set, measure a representative wider range and budget peak memory on the target host.

### A0–C8 with the two SVG templates

The full-range experiment uses the existing F♯4 and G4 SVG templates at all seven F♯–G pairs from octave 1 to 7. Both branches use the same 88-key view, contact-shadow compositor, 21 poses, and 759.5 CSS px fit. Backing stores were 759 × 52 at DPR 1 and 1519 × 105 at DPR 2. Chrome 158.0.8127.88 ran first and Firefox 161.0 followed. Each configuration used five loopback preparations with the PNG fetch cache bypassed, then one warm-up and three measured cycles per workload. The workloads are staggered F♯–G pairs with G♯ following G and an all-88-key press and release in four offset groups. The pairs use the study’s timeline at double speed with staggered starts across octaves.

| Browser and DPR | Median ready, PNG → direct | Pairs work p95, PNG → direct | All-88 work p95, PNG → direct | All-88 update interval p95, PNG → direct |
| --- | ---: | ---: | ---: | ---: |
| Chrome 1 | 3485 → 3035 ms | 5.6 → 5.7 ms | 19.9 → 19.8 ms | 33.3 → 33.3 ms |
| Chrome 2 | 3561 → 3068 ms | 5.4 → 5.5 ms | 19.5 → 19.8 ms | 33.4 → 33.4 ms |
| Firefox 1 | 358 → 587 ms | 5 → 5 ms | 15 → 15 ms | 17.42 → 17.40 ms |
| Firefox 2 | 352 → 590 ms | 6 → 6 ms | 15 → 15 ms | 17.40 → 17.46 ms |

Direct canvases were 450–493 ms faster to prepare in Chrome and 229–238 ms slower in Firefox. Chrome spent 199–206 ms synthesizing the replacement artwork, with the following loader stage falling from 3.47–3.55 seconds to 2.81–2.85 seconds. In Firefox, synthesis took 173–177 ms and the loader stage rose from 321–326 ms to 390–391 ms. The loader measurement includes fetch, decode, bitmap preparation, and compositor setup. The benchmark did not time these operations individually. Fitted draw p95 stayed within 3.4–3.6 ms for the pair workload in Chrome and 1–2 ms in Firefox. In the dense workload, Chrome’s fitted draw rose from 2.4 to 3.7 ms at DPR 1 and from 3.6 to 3.7 ms at DPR 2. Firefox was 1 ms in both modes. Update cadence stayed similar. Asset requests remained at 12,046,538 PNG bytes for the original and 9,855,483 for direct canvas.

The direct path prepared 189 pose bitmaps, including 42 cropped from the generated canvases, in each browser. Comparing this path with the earlier SVG-to-PNG route gave identical native pixels across 16 sampled poses and identical hits across all 8,151,000 native coordinates. This comparison checks the new handoff of the existing SVG artwork. The original PNG artwork is the timing baseline.

Memory was sampled separately at DPR 2, using three fresh browser processes per mode. Each cell reports the median of the process-tree peak above each run’s idle median. RSS was sampled every 20 ms. A second Firefox run sampled proportional set size (PSS), which apportions shared pages, at roughly 45 ms intervals plus sampling work.

| Browser and metric | Preparation peak above idle, PNG → direct | Playback peak above idle, PNG → direct |
| --- | ---: | ---: |
| Chrome RSS | 398 → 394 MiB | 391 → 398 MiB |
| Firefox RSS | 428 → 818 MiB | 580 → 977 MiB |
| Firefox PSS | 347 → 737 MiB | 495 → 890 MiB |

Firefox’s PSS reproduced the roughly 390 MiB increase during preparation and playback. The benchmark measures the whole browser process tree and does not attribute the increase to a specific allocation. Chrome’s small differences were within run-to-run variation. This headless desktop result leaves embedded hosts untested. The next experiment should isolate full-range bitmap cropping of canvas-backed sources in Firefox before expanding the SVG artwork set.

### Firefox with the two SVG atlases left uncropped

The scratch fixture varied one step in Firefox 161.0. Both modes generated the same two SVG atlases and resting-bed canvas. Both cropped the seven PNG atlases into 147 bitmaps. The uncropped mode sampled the two SVG atlases directly, skipping 42 bitmap crops. The A0–C8 range, 759.5 CSS px fit, asset requests, and staggered workloads matched the previous full-range benchmark. Each of the four timing configurations used five preparations, one warm-up, and three measured cycles per workload.

| DPR | Median ready, cropped → uncropped | Pair work p95 | All-88 work p95 | All-88 update interval p95 |
| --- | ---: | ---: | ---: | ---: |
| 1 | 677 → 490 ms | 5 → 6 ms | 14 → 16 ms | 17.48 → 17.38 ms |
| 2 | 594 → 505 ms | 6 → 7 ms | 15 → 17 ms | 17.48 → 17.52 ms |

Both modes produced 131 changed frames in each pair cycle and 83 in each all-88 cycle. The median setup stage following SVG synthesis fell from 421 to 294 ms at DPR 1 and from 389 to 295 ms at DPR 2. A separate native check found zero pixel differences over 16 snapshots and zero hit differences over all 8,151,000 native coordinates. Bitmap counts were 189 with cropping and 147 without, with zero bitmap errors in either path.

Memory was measured in three fresh processes per mode at DPR 2. The table gives the median of each run’s sampled peak above idle, using the same Firefox process-tree sampler as the prior PSS check.

| Memory metric | Preparation peak, cropped → uncropped | Playback peak, cropped → uncropped |
| --- | ---: | ---: |
| PSS | 719.0 → 347.5 MiB | 901.6 → 498.3 MiB |
| RSS | 794.3 → 424.6 MiB | 984.1 → 581.9 MiB |

Skipping the 42 canvas crops removed roughly 372 MiB of preparation PSS and 403 MiB during playback, returning both to the earlier original-PNG range on this host. The A/B isolates the memory increase to enabling the canvas crops in this workload. It does not identify which Firefox allocation is responsible. The change remains in the scratch benchmark. Verify the policy and its dense playback cost on target browsers and embedded hosts before expanding.

### Chrome and Anki Desktop crop comparison

The A0–C8 scratch benchmark repeated the Firefox crop comparison at the same fit and with the same two staggered workloads. Each timing configuration used five loopback preparations with the PNG fetch cache bypassed, then one warm-up and three measured cycles per workload. Both modes loaded the same 9,855,483 PNG body bytes. The switch skipped only the 42 crops of the generated SVG canvases. The existing PNG atlases retained 147 cropped bitmaps.

Chrome 158.0.8127.88 ran headless. Anki Desktop 26.09.3 ran the fixture in the actual reviewer using QtWebEngine 6.11.2 / Chromium 140, offscreen and in a disposable profile with only loopback networking. Artwork came from collection media. Startup measures the artwork request through the first populated canvas in the running browser or reviewer. [Official Anki release assets](https://github.com/ankitects/anki/releases/expanded_assets/26.09.3)

| Host and DPR | Median ready, cropped → uncropped | Pair work p95 | All-88 work p95 | All-88 update interval p95 |
| --- | ---: | ---: | ---: | ---: |
| Chrome 1 | 3020 → 3048 ms | 5.4 → 6.5 ms | 20.0 → 20.5 ms | 33.3 → 33.4 ms |
| Chrome 2 | 3154 → 3138 ms | 5.4 → 6.0 ms | 18.9 → 21.5 ms | 33.3 → 33.4 ms |
| Anki 1 | 4290 → 4199 ms | 4.7 → 5.8 ms | 16.6 → 17.3 ms | 33.2 → 16.8 ms |
| Anki 2 | 4290 → 4233 ms | 4.5 → 6.2 ms | 17.1 → 19.3 ms | 16.8 → 33.3 ms |

Both modes submitted all 131 changed poses for the pair workload on both hosts and DPRs. In the dense DPR 2 workload, observed submissions fell from 80–81 to 70–74 per cycle in Chrome and from 83 to 79 in Anki. Chrome’s p95 fit draw for that workload increased from 2.0 to 3.2 ms, and Anki’s from 2.1 to 3.7 ms. The Anki DPR 1 p95 interval was better in the uncropped run. Its update counts moved from 82–83 to 83, so the 33.2 to 16.8 ms change describes the measured tail rather than a doubling in the overall update rate.

Memory was sampled separately at DPR 2 in three fresh host processes per mode. The table gives the median of each run’s sampled peak above its idle median. The process-tree RSS samples were taken at roughly 20 ms intervals plus sampling work. RSS includes host overhead and can count shared pages multiple times.

| Host | Preparation peak RSS, cropped → uncropped | Playback peak RSS, cropped → uncropped |
| --- | ---: | ---: |
| Chrome | 387.0 → 369.5 MiB | 391.6 → 341.3 MiB |
| Anki Desktop | 363.7 → 332.2 MiB | 330.6 → 314.7 MiB |

On each host, the cropped and uncropped modes matched exactly across 16 native pose snapshots and all 8,151,000 native hit coordinates. The bitmap count fell from 189 to 147, with zero bitmap failures in either mode. This A/B used the existing two-template SVG prototype in both branches. The prior full-range comparison with the original PNGs covers Chrome and Firefox. [Original PNG benchmark](#a0c8-with-the-two-svg-templates)

Uncropped canvases saved peak RSS on both hosts and changed median readiness by less than 100 ms. Dense DPR 2 playback submitted fewer updates on both hosts, and Anki’s p95 update interval moved from one refresh to two on the test system. These are offscreen Linux results for two SVG templates. Keep the compositor policy open and test rasterizing each SVG pose directly into a key-sized surface to see whether it retains fast draws and avoids the whole-atlas crop cost.

### Key-sized SVG pose bitmaps at DPR 2

The scratch fixture reused the A0–C8 range, 759.5 CSS px fit and 1519 × 105 backing store from the previous crop comparison. The third mode drew each of the 21 F♯4 and 21 G4 SVG poses into a key-sized `OffscreenCanvas`, then transferred the result to an `ImageBitmap`. F♯4 used a 116 × 466 surface and G4 a 212 × 749 surface. One staging surface per template handled all depths, with each transfer giving the next pose an empty drawing surface. The compositor reused the finished bitmaps across seven octaves through the same lookup used for cropped frames. The 42 finished bitmap surfaces have the same total pixel area as the two atlases. Each mode kept the same resting bed, cavities, contact shadows, and 147 bitmap crops from the seven PNG atlases. PNG requests totaled 9,855,483 body bytes in each mode.

Chrome 158.0.8127.88 ran headless on Linux. Anki Desktop 26.09.3 ran the same fixture bundle in an offscreen reviewer using QtWebEngine 6.11.2. Each host used a fresh process for each timing mode, with five loopback preparations that bypassed the fetch cache. Startup covers the artwork request through the first populated canvas in the running host. Each playback workload ran once to warm up and three times for timing. Memory ran separately in three fresh processes per mode. It is the median sampled process-tree RSS peak above each run’s idle median, with samples about 20 ms apart plus sampling work. The playback memory window includes one staggered pair cycle and one dense all-88 cycle.

The 16 native snapshots for the uncropped atlas matched the cropped atlas exactly. The key-sized bitmaps matched at rest and differed by at most 2 levels on the 0–255 scale across 36 snapshots on each host. These snapshots exercise all 21 levels of both keys, including different relative depths across seven octaves. Across the 36 snapshots, 1.30% of compared channels differed. The first attempt that created bitmaps directly from decoded SVGs showed the same pixel differences. Each mode matched the cropped atlas at all 8,151,000 native hit coordinates on both hosts. The key-sized run created 42 pose bitmaps with zero SVG atlas crops, and the verification recorded zero bitmap errors.

The initial Chrome 158 run measured 3,082 / 3,060 / 3,049 ms of median startup and 18.9 / 19.8 / 19.6 ms of p95 dense update work for the cropped atlas, uncropped atlas and key-sized bitmaps, respectively. All three measured a 33.3 ms p95 interval. The temporary logs expired before the full comparison could be recovered, so the timing and memory series was rerun on Chrome 159.0.8154.58 and the same Anki Desktop release. Anki's release archive matched the publisher's SHA-256. [Official Anki release assets](https://github.com/ankitects/anki/releases/expanded_assets/26.09.3)

| Host and mode | Median startup | Dense work p95 | Dense interval p95 | Dense updates per cycle |
| --- | ---: | ---: | ---: | ---: |
| Chrome, cropped atlas | 2,707 ms | 16.3 ms | 16.8 ms | 83 |
| Chrome, uncropped atlas | 2,691 ms | 16.8 ms | 16.8 ms | 83 |
| Chrome, key-sized bitmaps | 2,753 ms | 16.2 ms | 16.8 ms | 83 |
| Anki Desktop, cropped atlas | 3,944 ms | 16.1 ms | 16.8 ms | 83 |
| Anki Desktop, uncropped atlas | 3,833 ms | 17.2 ms | 16.8 ms | 83 |
| Anki Desktop, key-sized bitmaps | 3,898 ms | 15.8 ms | 16.8 ms | 83 |

Key-sized preparation took 62 ms longer than uncropped in Chrome and 65 ms longer in Anki. Compared with cropping, it took 45 ms longer in Chrome and 45 ms less in Anki, using the unrounded medians. Dense cadence was identical across all six configurations in this rerun. The key-sized path used 0.6 ms less p95 dense update work than uncropped in Chrome and 1.4 ms less in Anki. All modes submitted 131 updates per staggered pair cycle.

| Host and mode | Preparation peak RSS above idle | Playback peak RSS above idle |
| --- | ---: | ---: |
| Chrome, cropped atlas | 398.6 MiB | 400.5 MiB |
| Chrome, uncropped atlas | 356.2 MiB | 375.8 MiB |
| Chrome, key-sized bitmaps | 370.9 MiB | 375.1 MiB |
| Anki Desktop, cropped atlas | 327.9 MiB | 331.5 MiB |
| Anki Desktop, uncropped atlas | 332.6 MiB | 315.2 MiB |
| Anki Desktop, key-sized bitmaps | 316.7 MiB | 314.8 MiB |

Key-sized bitmaps reduced median playback peak RSS versus cropping by 25.4 MiB in Chrome and 16.7 MiB in Anki. Playback memory was within 1 MiB of the uncropped mode on both hosts. Preparation favored the uncropped atlas in Chrome and the key-sized path in Anki. The three preparation runs overlapped across modes in both hosts. Chrome's playback ranges overlapped as well. In Anki, the three cropped playback peaks ranged from 330.7 to 332.7 MiB and the three key-sized peaks ranged from 313.7 to 315.6 MiB.

Key-sized bitmaps are a candidate for retaining cropped-atlas update work with playback memory close to the uncropped atlas. Before adopting the path or expanding the SVG set, check the moving-pixel differences at fitted size and repeat the memory comparison in Firefox, where cropping the SVG atlases had the largest measured cost.

### Fitted pose fidelity and Firefox memory

The A0–C8 fixture used a 759.5 CSS px fit and a 1519 × 105 backing store at DPR 2. It sampled nine deterministic snapshots along the staggered press and release of the seven F♯–G pairs, with G♯ following G. Captures included the initial and final rest, independent intermediate depths, and near-full travel. Comparisons used the cropped SVG atlas as the baseline and measured the fitted Canvas backing raster and the on-screen capture separately.

Uncropped output matched the cropped baseline exactly in all three hosts. Key-sized output also matched exactly in Firefox 162.0. Chrome 159 and the Anki Desktop 26.09.3 reviewer matched at rest. In motion, the maximum difference was 2 levels on the 0–255 channel scale, and the mean absolute RGB error across the nine screenshots was 0.0066 levels in Chrome and 0.0078 in Anki. At the most different snapshot, 4,429 of 159,495 screenshot pixels changed in Chrome and 4,899 in Anki. The fitted backing raster had a maximum of 4,899 changed pixels in both hosts. The benchmark checked the existing SVG artwork across preparation modes and used headless browsers and an offscreen reviewer on Linux.

Firefox 162.0 ran three fresh processes per mode, rotating mode order. The three modes used identical PNG assets, fit, SVG poses and compositor. The mode selected cropped SVG atlases, uncropped SVG atlases or 42 transferred key-sized bitmaps. Each playback measurement included the staggered pair cycle and the dense 88-key cycle. Linux `smaps_rollup` provided RSS and PSS for the process tree about every 45 ms plus sampling work. Each table entry gives the median of three sampled peaks above the corresponding idle baseline. The short preparation window produced six or seven samples per run.

| SVG mode | Preparation PSS | Playback PSS | Preparation RSS | Playback RSS |
| --- | ---: | ---: | ---: | ---: |
| Cropped atlas | 693.4 MiB | 887.5 MiB | 702.6 MiB | 902.2 MiB |
| Uncropped atlas | 339.5 MiB | 487.9 MiB | 348.2 MiB | 503.3 MiB |
| Key-sized bitmaps | 329.2 MiB | 487.0 MiB | 341.5 MiB | 571.1 MiB |

Key-sized bitmaps cut median peak PSS by 364.3 MiB during preparation and 400.5 MiB during playback versus cropping. Median playback PSS was within 1 MiB of the uncropped mode, with a wider range across fresh processes (467.1–599.7 MiB versus 438.8–493.1 MiB). Median playback RSS was 67.8 MiB higher than uncropped. PSS apportions shared pages, and the samples do not isolate which allocations caused the run-to-run spread.

### Adding E4 to the key-sized path

The E4–F4 seam study at `/demo/ivory-interiors.html?study=seam` compares the original PNG implementation with the key-sized SVG implementation. The timeline moves E4 and F4 independently through press, hold and release, with F4 using PNG artwork in both columns. At DPR 2, the nine fitted Firefox snapshots used a 628 × 322 backing store per column. Mean absolute RGB error was 6.15–6.48 levels across E4 and 16.91–18.31 in a narrow strip spanning the seam (octave source x = 624–639), on the 0–255 scale. The F4 interior control (x = 648–769) matched exactly. The comparison shows the largest visible differences at E4’s right edge and front lip.

The incremental A0–C8 benchmark used the same key-sized preparation function as the demo and held fit (759.5 CSS px), backing store (1519 × 105), DPR (2) and workloads fixed. The two-template mode used F♯4/G4 bitmaps and the E PNG atlas. The three-template mode used 21 additional E4 bitmaps in place of that atlas. Both modes moved E–F and F♯–G in the staggered workload and pressed all 88 keys in the dense workload. Five no-cache loopback preparations supplied each startup median. Playback used a warm-up and three timed cycles per workload. Memory used separate fresh processes and sampled process-tree RSS over preparation and one cycle of each workload.

The three-template mode fetched 8,028,842 PNG body bytes versus 9,855,483 for two templates, saving 1,826,641 bytes (18.5%). The 21 E4 SVG poses generate 68,668 bytes of markup, or 8,546 bytes gzipped together in Node. They are generated locally. The E4 pose bitmaps represent 12.6 MiB of RGBA pixels before browser overhead, and they take the place of the E4 bitmap crops from the PNG atlas. The comparison demo loads the original PNGs for its reference column.

| Host | Median startup, two → three | Dense work p95 | Dense interval p95 | Dense updates per cycle |
| --- | ---: | ---: | ---: | ---: |
| Chrome 159 | 2,670 → 2,329 ms | 15.9 → 16.4 ms | 16.8 → 16.8 ms | 83 → 83 |
| Anki Desktop 26.09.3 | 3,866 → 3,325 ms | 15.7 → 15.9 ms | 16.8 → 16.8 ms | 83 → 83 |
| Firefox 162 | 436 → 480 ms | 13 → 13 ms | 17.34 → 17.42 ms | 83 → 83 |

| Host | Preparation peak RSS above idle, two → three | Playback peak RSS above idle, two → three |
| --- | ---: | ---: |
| Chrome 159 | 417.5 → 366.1 MiB | 408.2 → 371.4 MiB |
| Anki Desktop 26.09.3 | 315.3 → 309.5 MiB | 317.4 → 310.1 MiB |
| Firefox 162 | 349.5 → 345.9 MiB | 508.1 → 512.5 MiB |

The RSS entries are medians of three fresh-process peaks above the idle median. Firefox’s playback sample ranges overlapped (480.7–520.5 MiB with two templates and 491.8–516.4 MiB with three). The staggered workload submitted 131 updates per cycle in Chrome and Anki. Firefox submitted 131 with two templates and 130–131 with three. The dense workload kept its measured cadence across hosts. E4’s right bevel and front lip are the next artwork review targets.

### Adding F4 to the key-sized path

The E4–F4 seam study presents synchronized rest, half travel and full travel in addition to the independent press and release player. Both E4 and F4 use key-sized SVG pose bitmaps in the SVG column. At DPR 2, the Firefox captures used the same 628 × 322 backing store per column as the E4 study. In the 11 sampled timeline frames, F4’s mean absolute RGB error was 6.26–6.44 levels across the key. In the E–F seam strip, it was 10.66–11.11 levels on the 0–255 scale, up from 4.73–5.19 with PNG F4. The left bevel of F4 remains the most visible difference in that strip.

The A0–C8 comparison used the 759.5 CSS px fit and 1519 × 105 backing store at DPR 2. Three templates used key-sized E4, F♯4 and G4 bitmaps with the F4 PNG atlas. Four templates added 21 F4 bitmaps. Ivory already shares the F4 artwork template between C and F, and the SVG path uses the same prepared poses and resting replacement for both. The seam fixture confirmed the vector replacement on the resting C4 face and exact matches in the sampled C♯4 and D4 control areas. The dense all-88 workload includes both pitch classes. The staggered workload, five startup preparations, playback warm-up and three timed cycles matched the E4 benchmark, with three separate RSS runs per mode.

The fourth template removed 1,820,048 PNG body bytes from the isolated SVG path, taking it from 8,028,842 to 6,208,794 bytes. The local generator emitted 98,933 bytes of F4 SVG markup for all 21 poses, or 9,926 bytes gzipped together in Node. The F4 bitmaps represent 12.6 MiB of RGBA pixels before browser overhead and replace crops of the same dimensions. The comparison fixture continues to load the PNG reference for its original column.

| Host | Median startup, three → four | Dense work p95 | Dense interval p95 | Dense updates per cycle |
| --- | ---: | ---: | ---: | ---: |
| Chrome 159 | 2,369 → 2,011 ms | 15.9 → 15.6 ms | 16.8 → 16.8 ms | 83 → 83 |
| Anki Desktop 26.09.3 | 3,381 → 2,915 ms | 15.4 → 15.9 ms | 16.8 → 16.8 ms | 83 → 83 |
| Firefox 162 | 499 → 592 ms | 13 → 13 ms | 17.46 → 17.56 ms | 83 → 83 |

| Host | Preparation peak RSS above idle, three → four | Playback peak RSS above idle, three → four |
| --- | ---: | ---: |
| Chrome 159 | 370.5 → 358.8 MiB | 372.6 → 366.8 MiB |
| Anki Desktop 26.09.3 | 312.3 → 334.4 MiB | 312.0 → 304.4 MiB |
| Firefox 162 | 379.0 → 393.2 MiB | 548.4 → 555.0 MiB |

F4 shortened median startup by 358 ms in Chrome and 467 ms in Anki, and added 93 ms in Firefox. All six configurations submitted 83 dense updates per cycle. The median Firefox playback peak RSS rose by 6.6 MiB, with overlapping sample ranges across the three fresh processes per mode. Anki’s preparation peak RSS also had overlapping sample ranges. These process-tree measurements include browser overhead.

### Adding D4 to the key-sized path

The D4–E4 study at `/demo/ivory-interiors.html?study=de-seam` compares the original PNGs with the key-sized SVG implementation at matched 0%, 50%, and 100% travel. It also retains independent timeline playback. D4 uses two notches for the adjacent black caps, with separate face, bevel and front-lip paint.

At 628 × 322 fitted backing pixels per column in Firefox, the three static captures measured mean absolute RGB error of 4.74, 5.07 and 4.96 levels across D4 on the 0–255 scale. The narrow seam strip (octave source x = 414–429) measured 10.73, 10.50 and 10.26 levels. The right shoulder below D♯4 and the front corner of D4 remain visible differences.

The incremental A0–C8 run compared the existing E4, F4, F♯4 and G4 pose bitmaps with the same branch plus 21 D4 pose bitmaps. Both used the previous 759.5 CSS px fit and 1519 × 105 backing store at DPR 2, the same staggered and all-88 workloads, five loopback preparations, one playback warm-up and three timed cycles per workload. The dense workload exercises D as well as the earlier templates. The fifth template replaced the D PNG atlas and removed 1,555,823 PNG body bytes from the isolated SVG path, taking it from 6,208,794 to 4,652,971 bytes. The local generator emitted 64,887 bytes of D4 SVG markup for the 21 poses. The original PNG comparison still loads the D atlas.

| Host | Median startup, four → five | Dense work p95 | Dense interval p95 | Dense updates per cycle |
| --- | ---: | ---: | ---: | ---: |
| Chrome 159 | 2,130 → 1,794 ms | 16.7 → 16.7 ms | 16.8 → 33.2 ms | 83 → 81–83 |
| Anki Desktop 26.09.3 | 2,959 → 2,430 ms | 16.3 → 16.3 ms | 16.8 → 16.8 ms | 83 → 83 |
| Firefox 162 | 654 → 785 ms | 14 → 13 ms | 17.48 → 17.46 ms | 83 → 83 |

Chrome’s fifth-template run submitted 83, 83 and 81 dense updates. Its p95 interval increased by about one refresh despite stable measured callback work. The three timed cycles show a tail change in that run. More cycles would be needed to establish whether it repeats.

| Host | Preparation peak RSS above idle, four → five | Playback peak RSS above idle, four → five |
| --- | ---: | ---: |
| Chrome 159 | 363.6 → 342.1 MiB | 365.4 → 379.2 MiB |
| Anki Desktop 26.09.3 | 318.0 → 310.8 MiB | 304.4 → 297.0 MiB |
| Firefox 162 | 468.8 → 468.3 MiB | 612.6 → 627.7 MiB |

RSS is the median of three fresh-process sampled peaks above idle. Chrome and Firefox playback sample ranges overlapped across modes. The isolated path fetched 25.1% fewer PNG bytes. Median startup fell 336 ms in Chrome and 529 ms in Anki and rose 131 ms in Firefox.

#### Chrome dense playback repeatability

Chrome 159.0.8154.58 repeated the A0–C8 all-88 workload at 759.5 CSS px and DPR 2, using the current refined D4 artwork. Four paired rounds alternated mode order, with a fresh process and profile for each mode in each round. Each process prepared artwork once, warmed up with one dense cycle and ran five measured cycles. Update intervals use consecutive changed updates within the press and release windows. Startup is the median of the four fresh-process preparations per mode.

| Metric | D4 PNG | D4 key-sized SVG |
| --- | ---: | ---: |
| Median artwork startup | 2,118.1 ms | 1,786.5 ms |
| Pooled update interval p50 / p95 | 16.7 / 33.3 ms | 16.7 / 33.3 ms |
| Intervals over 25 ms | 98 / 1,602 (6.12%) | 85 / 1,615 (5.26%) |
| Process runs with interval p95 above 25 ms | 2 / 4 | 1 / 4 |
| Cycles with interval p95 above 25 ms | 4 / 20 | 2 / 20 |
| Cycles with 83 submitted updates | 16 / 20 | 18 / 20 |
| Pooled synchronous update work p95 | 17.5 ms | 16.6 ms |

The longer p95 appeared in one SVG process and two PNG processes. Several processes in each mode landed at 4.94% of intervals above 25 ms, just below the 5% threshold where p95 moves from one refresh to two. The rerun showed no consistent D4-specific cadence penalty under these conditions. Process-to-process variability prevents attributing the lower observed slow-interval rate to D4.

### Adding A4 to the key-sized path

The G4–A4 comparison at `/demo/ivory-interiors.html?study=ga-seam` shows original PNGs beside the vectorized keys at matched 0%, 50%, and 100% travel and provides an independent timeline. In Firefox’s 628 × 322 fitted captures at DPR 2, the mean absolute RGB error across A4 was 4.59, 4.88 and 4.67 levels on the 0–255 scale. The narrow G–A seam strip (octave source x = 1046–1061) measured 12.92, 12.44 and 12.16 levels. The bevel below G♯4 and the front lip are visible differences.

The Chrome A0–C8 rerun used the previous paired dense-playback protocol at 759.5 CSS px and DPR 2. Four paired rounds alternated order, with fresh processes, one preparation, one warm-up and five measured dense cycles per mode per round. The five-template mode used the PNG atlas for A. The six-template mode used 21 key-sized SVG pose bitmaps for A, reducing isolated PNG requests from 4,652,971 to 3,109,896 bytes. The side-by-side fixture still requests all PNG artwork for the reference column.

| Metric | A4 PNG | A4 key-sized SVG |
| --- | ---: | ---: |
| Median artwork startup | 1,846.6 ms | 1,455.1 ms |
| Pooled dense update interval p50 / p95 | 16.7 / 33.2 ms | 16.7 / 16.8 ms |
| Intervals over 25 ms | 85 / 1,615 (5.26%) | 80 / 1,620 (4.94%) |
| Cycles with 83 submitted updates | 17 / 20 | 20 / 20 |
| Pooled synchronous update work p95 | 17.1 ms | 16.7 ms |

All four SVG A4 processes reported a 16.8 ms dense p95 interval. Two PNG A4 processes reached 33.2 ms. The two pooled slow-interval rates were close to the 5% threshold, so the p95 shift reflects a small difference in the measured tail. Adding A4 saved 1,543,075 bytes (33.2%) of isolated PNG requests and shortened median artwork startup by 391.5 ms in this Chrome run.

### Adding B4 to the key-sized path

The A4–B4 comparison at `/demo/ivory-interiors.html?study=ab-seam` shows the original PNGs beside the vectorized keys at matched 0%, 50%, and 100% travel. It also provides the independent timeline. In Firefox at DPR 2, the 628 × 322 fitted captures measured mean absolute RGB error of 7.37, 7.41 and 7.28 levels across B4 on the 0–255 scale. The narrow A–B seam strip (octave source x = 1252–1267) measured 5.65, 5.41 and 5.37 levels. B4’s shoulder below A♯4 and the front lip show visible differences.

The A0–C8 rerun used Chrome 159.0.8154.58 at 759.5 CSS px and DPR 2. Four paired rounds alternated mode order, with fresh processes and profiles, one preparation, one warm-up and five measured dense cycles per mode per round. The six-template mode used the PNG atlas for B. The seven-template mode used 21 key-sized SVG pose bitmaps for B. It reduced isolated PNG requests from 3,109,896 to 1,624,891 bytes. The study loads the PNG artwork for the reference column.

| Metric | B4 PNG | B4 key-sized SVG |
| --- | ---: | ---: |
| Median artwork startup | 1,482.5 ms | 1,147.4 ms |
| Pooled dense update interval p50 / p95 | 16.7 / 16.8 ms | 16.7 / 33.3 ms |
| Intervals over 25 ms | 80 / 1,620 (4.94%) | 86 / 1,614 (5.33%) |
| Cycles with 83 submitted updates | 20 / 20 | 19 / 20 |
| Pooled synchronous update work p95 | 16.6 ms | 16.7 ms |

One SVG B4 cycle submitted 77 updates and accounted for the longer interval tail. The other three SVG processes had the same 4.94% slow-interval rate as the PNG processes. The pooled measurements straddled 5%, where p95 moved from one refresh to two. B4 saved 1,485,005 bytes (47.8%) of isolated PNG requests and shortened median artwork startup by 335.1 ms in this Chrome run.

### Adding G♯4 to the key-sized path

The study at `/demo/ivory-interiors.html?study=gs-contact` shows G♯4 between G4 and A4 at matched 0%, 50%, and 100% travel, with the original PNGs alongside. The timeline moves G♯4 independently against the two white keys. At Firefox DPR 2, the 628 × 322 fitted captures measured mean absolute RGB error of 7.33, 7.45 and 7.56 levels across the G♯4 tile on the 0–255 scale. The front rim and slope remain visible differences.

The A0–C8 rerun used the same paired Chrome protocol at 759.5 CSS px and DPR 2. Four rounds alternated mode order, with fresh Chrome processes and profiles, one preparation, one warm-up and five measured dense cycles per mode per round. Ivory shares G♯ artwork with C♯ and D♯. The eight-template mode prepares 21 key-sized SVG pose bitmaps for that shared template and replaces it at every resting placement. It reduced isolated PNG requests from 1,624,891 to 1,098,756 bytes. The study loads the PNG artwork for the reference column.

| Metric | G♯4 PNG | G♯4 key-sized SVG |
| --- | ---: | ---: |
| Median artwork startup | 1,153.2 ms | 1,122.3 ms |
| Pooled dense update interval p50 / p95 | 16.7 / 33.2 ms | 16.7 / 16.8 ms |
| Intervals over 25 ms | 81 / 1,619 (5.00%) | 80 / 1,620 (4.94%) |
| Cycles with 83 submitted updates | 19 / 20 | 20 / 20 |
| Pooled synchronous update work p95 | 16.7 ms | 16.6 ms |

One PNG cycle submitted 82 updates. The modes fell on opposite sides of the 5% threshold by one slow interval, which accounts for the change in p95. The isolated path fetched 526,135 fewer PNG bytes (32.4%). Median startup fell by about 31 ms, with overlapping startup times across the four pairs.

### Adding the A♯4 cap to the key-sized path

The study at `/demo/ivory-interiors.html?study=as-contact` shows A♯4 between A4 and B4 at matched 0%, 50%, and 100% travel, with the original PNGs alongside. The timeline moves A♯4 independently against the two white keys. At Firefox DPR 2, the 628 × 322 fitted captures measured mean absolute RGB error of 7.88, 8.11 and 8.22 levels across the A♯4 tile on the 0–255 scale. The front rim and slope remain visible differences.

The A0–C8 rerun used Chrome 159.0.8154.58 and the same paired protocol at 759.5 CSS px and DPR 2. Four rounds alternated mode order, with fresh browsers and profiles, one preparation, one warm-up and five measured dense cycles per mode per round. The nine-template mode prepared 21 key-sized SVG pose bitmaps for A♯4. It reduced isolated PNG requests from 1,098,756 to 597,455 bytes, keeping the PNG rest bed and cavities. The study loads the PNG artwork for the reference column.

| Metric | A♯4 PNG | A♯4 key-sized SVG |
| --- | ---: | ---: |
| Median artwork startup | 1,088.1 ms | 1,009.0 ms |
| Pooled dense update interval p50 / p95 | 16.7 / 16.8 ms | 16.7 / 33.2 ms |
| Intervals over 25 ms | 80 / 1,620 (4.94%) | 82 / 1,618 (5.07%) |
| Cycles with 83 submitted updates | 20 / 20 | 18 / 20 |
| Pooled synchronous update work p95 | 16.5 ms | 16.7 ms |

Two cycles in one SVG process submitted 82 updates each. The other three SVG processes had the same 4.94% slow-interval rate as the PNG processes. The pooled rates straddled 5%, where p95 moved from one refresh to two. The isolated path fetched 501,301 fewer PNG bytes (45.6%) and median startup fell by 79.1 ms.

### Complete SVG motion set against all PNGs

The full study at `/demo/ivory-interiors.html?study=full` renders all 88 keys in each column at matched rest, half travel and full travel. The Firefox screenshot sheet uses a 1519 × 105 backing store per column at DPR 2. Mean absolute RGB error across the fitted keyboard was 6.69, 6.98 and 6.95 levels respectively on the 0–255 scale.

The separate Chrome run compares all nine PNG atlases with 189 key-sized SVG pose bitmaps. Both modes use the same A0–C8 range, 759.5 CSS px fit and DPR 2, and share the compositor and dense workload from the paired template checks. Four paired rounds alternate order. Each mode gets a fresh process and profile per round, one preparation, one warm-up and five measured dense cycles. Isolated PNG requests total 12,046,538 bytes in the original path and 597,455 bytes in the SVG path. The SVG path generates pose artwork locally and continues to fetch the PNG resting bed and cavities.

| Metric | All PNG | Nine SVG templates |
| --- | ---: | ---: |
| Median artwork startup | 3,222.5 ms | 1,082.8 ms |
| Pooled dense update interval p50 / p95 | 16.7 / 33.2 ms | 16.7 / 16.8 ms |
| Intervals over 25 ms | 81 / 1,619 (5.00%) | 80 / 1,620 (4.94%) |
| Cycles with 83 submitted updates | 19 / 20 | 20 / 20 |
| Pooled synchronous update work p95 | 17.2 ms | 17.0 ms |

The SVG path shortened median artwork startup by 2.14 seconds (66.4%) and fetched 95.0% fewer PNG bytes. Those payload figures apply to isolated paths. The comparison page also loads the PNG column. One all-PNG cycle submitted 82 updates. The slow-interval rates landed on opposite sides of 5%, accounting for the difference between the pooled p95 values.
