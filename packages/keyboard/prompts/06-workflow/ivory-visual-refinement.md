# Refine one Ivory SVG region

See the [hands-on guide](../../docs/guides/ivory-visual-refinement.md) for the comparison page, SVG basics and a worked rim example.

Use the key, region and constraints in my message. If I say “continue”, use the latest relevant handoff in [PROJECT_STATE.md](../../PROJECT_STATE.md). Treat a coordinate or frame as a clue to inspect the surrounding feature through travel. Work on one region per session.

Follow the applicable `AGENTS.md` files and the [Ivory study skill](../../skills/ivory-study/SKILL.md). Keep context small. Read the current status, the relevant checkpoint and only the source, decisions and fixture details needed for this region. Reuse local comparison scripts where available. Summarize logs and inspect cropped images.

## Decide whether to edit

1. Capture the current working tree, including uncommitted artwork, as the baseline. Compare the reference PNG and rendered SVG at matching pose, scale and DPR. Keep the reference and captures local.
2. Judge at 1× and normal fitted size first. Watch press and release through all 21 poses. Check rest, the reported frame, adjacent poses and full press. Use 3× crops to diagnose visible problems.
3. Prioritize broken silhouettes, bent rims, seams, jagged edges and flicker, then uneven shading or reflections. Ignore isolated RGB discrepancies invisible at normal size. If the region already looks convincing and stable, leave the artwork unchanged and report that finding.

## Prefer large, continuous shapes

When the visual difference is negligible, choose the fewest large, coherent SVG shapes that describe the feature. For example, draw a straight rim as one continuous strip with a shared gradient. Accept small local color errors to keep the line straight and avoid assembling it from many tiny strokes or rectangles.

Use smooth gradients with few stops and tie movement to shared geometry. Add a smaller detail only when it fixes a visible artifact that the larger shape cannot resolve cleanly. Avoid per-pixel patches and frame-specific exceptions. Preserve prior corrections, protected areas, alpha and hit boundaries. Leave unrelated details alone.

## Verify and stop

- Iterate with focused before/after crops and playback. Compare both versions against the PNG. A lightly blurred regional RGB comparison can help judge broad shading. Check edges, straightness, protected areas and motion separately on unblurred renders.
- Stop when the feature looks natural at normal size and remains stable through motion. Keep the simpler version when extra detail only improves the numeric score. Discard only your own unsuccessful experiments.
- For a changed region, run the applicable package and Ivory verification suites once on the final candidate, including source and bundled browser checks at DPR 1 and 2. Repeat affected checks after any fixes.
- Record a concise handoff with the visual finding, changes, exact commands, results, limitations and next visible issue, if any. Avoid a queue of adjacent pixels. Do not commit or push.
