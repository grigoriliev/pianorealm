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

The synchronous `toDataURL()` call dominated the first export click measurement. The handler switched to `toBlob()` and began capturing the selection and annotations before encoding. A Unicode-aware XML character check also replaced the per-code-point loop for large attribute values while retaining the existing invalid-character and surrogate checks. In the observed runs SVG serialization fell from roughly 47–50 ms to 4–5 ms in Chrome, and from 25–33 ms to 15–19 ms in Firefox. PNG encoding remained the largest component of export ready time. [Artwork compositor](../demo/ivory-artwork.ts) · [Download handler](../demo/ivory-octave.ts) · [XML validation](../src/internal/xml-text.ts)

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
