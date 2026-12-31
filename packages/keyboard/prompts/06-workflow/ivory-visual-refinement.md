# Inspect or refine one Ivory SVG region

See the [hands-on guide](../../docs/guides/ivory-visual-refinement.md) for the comparison page, SVG basics and a worked rim example.

Use the key, region and constraints in my message. If I say “continue”, use the latest relevant handoff in [PROJECT_STATE.md](../../PROJECT_STATE.md). Treat a coordinate or frame as a clue to inspect the surrounding feature through travel. Work on one feature per refinement session.

Follow the applicable `AGENTS.md` files and the [Ivory study skill](../../skills/ivory-study/SKILL.md). Keep context small. Read the current status, the relevant checkpoint and only the source, decisions and fixture details needed for this region. Reuse local comparison scripts where available. Summarize logs and inspect cropped images.

## Choose the review mode

- **Discovery** — For a scan, review-only request or unspecified feature, inspect the requested key or region and stop before editing. Report up to five distinct findings worth inspecting, including any that disappear at normal size. Recommend at most one feature to review next.
- **Refinement** — When asked to improve a specific feature, save the working generator before the first edit. Use that same baseline throughout the session. Respect any narrower limits in my message.

## Find small differences

Follow the [local comparison guide](../../docs/guides/ivory-visual-refinement.md#scan-for-small-differences). From `packages/keyboard`, run `node tests/artifacts/ivory-local-diff.mjs KEY NEW_DIRECTORY`. Match held neighbors and use a native key-relative region large enough for the feature's full travel. Inspect the fitted and native reports. Keep reports and the baseline outside the repository.

Check the overlapping 4, 8, 16 and 32 px windows alongside the regional mean. Inspect heatmaps, peak poses, adjacent poses and persistence. Look for brief spikes as well as persistent differences. Confirm which key paints a shared edge. Narrow the scan if unrelated differences dominate. A high score is a lead for visual review. It does not authorize an edit.

## Decide whether to edit

1. Include uncommitted artwork in the baseline. Compare the reference PNG and rendered SVG at matching pose, scale and DPR. Keep the reference and captures local.
2. Judge at 1× and normal fitted size first. Watch press and release through all 21 poses. Check rest, the reported frame, adjacent poses and full press. Use 3× crops to diagnose visible problems.
3. Prioritize broken silhouettes, bent rims, seams, jagged edges and flicker, then uneven shading or reflections. Ignore isolated RGB discrepancies invisible at normal size. If the region already looks convincing and stable, leave the artwork unchanged and report that finding.

## Prefer large, continuous shapes

When the visual difference is negligible, choose the fewest large, coherent SVG shapes that describe the feature. For example, draw a straight rim as one continuous strip with a shared gradient. Accept small local color errors to keep the line straight and avoid assembling it from many tiny strokes or rectangles.

Use smooth gradients with few stops and tie movement to shared geometry. Add a smaller detail only when it fixes a visible artifact that the larger shape cannot resolve cleanly. Avoid per-pixel patches and frame-specific exceptions. Preserve prior corrections, protected areas, alpha and hit boundaries. Leave unrelated details alone.

## Verify and stop

- After an edit, rerun the same scan with `--before` pointing to the saved generator and a fresh output directory. Review local increases even when the regional mean improves. Confirm that any tradeoff preserves visible edges and motion. Report unresolved increases and protected areas checked.
- Iterate with focused before/after crops and playback. Compare both versions against the PNG. A lightly blurred regional RGB comparison can help judge broad shading. Check edges, straightness, protected areas and motion separately on unblurred renders.
- Stop when the feature looks natural at normal size and remains stable through motion. Keep the simpler version when extra detail only improves the numeric score. Discard only your own unsuccessful experiments.
- For a changed region, run the applicable package and Ivory verification suites once on the final candidate, including source and bundled browser checks at DPR 1 and 2. Repeat affected checks after any fixes.
- Record a concise handoff with the visual finding, changes, exact commands, results, limitations and next visible issue, if any. Avoid a queue of adjacent pixels. Do not commit or push.
