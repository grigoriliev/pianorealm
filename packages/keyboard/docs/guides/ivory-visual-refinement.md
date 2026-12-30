# Improving Ivory SVG artwork

The goal is a key that looks like the photographed reference and moves smoothly. A straight highlight that stays steady through a press is worth a few small differences in color. This walkthrough uses the A♯4 front rim to show how to decide what to change and when to stop.

## Start with a side-by-side comparison

From the repository root, with the keyboard dependencies installed, run

```sh
cd packages/keyboard
npm run dev:demo
```

1. Open [A♯4 between A4 and B4](http://127.0.0.1:5173/demo/ivory-interiors.html?study=as-contact). Use the port Vite prints if it differs. This page loads the bundled artwork. No previous session captures are needed.
2. Click **Play**. The left column shows the original PNG and the right shows the SVG rendering. Look at the whole key first. Does the reflection bend, flicker, or separate from the front edge? Watch the release too.
3. Drag **Timeline** until the label reads **A♯4 90% · A4 and B4 100%**. That is pose 18 of 0–20, with both white neighbors fully pressed. Compare 85%, 90% and 95%. The slider tracks time, so use the depth label to identify a pose.
4. Save a local screenshot before editing. Keep the viewport, browser zoom, device pixel ratio (DPR) and neighboring keys the same for the next capture. Include enough of the straight rim to judge the corner in context.

The page fits each keyboard to its column. A screenshot at 100% browser zoom can still be scaled. For exact coordinates, compare the native key images before fitting. In a key image, x increases to the right and y increases downward from the top left. A point such as (26, 359) belongs to that key, not the browser window.

## How a drawing becomes a moving key

Start in [vector-keys.ts](../../src/ivory/vector-keys.ts). Search for `as4` (A♯4, MIDI 70). The function `svgPoseAt(frame)` supplies the geometry for a depth. Then `svgKey(key, pose)` builds an SVG at the key’s native size.

- A **path** describes an outline. A rectangle is useful for a straight strip. A **clip** limits where a shape can paint.
- A **gradient** describes how color or opacity changes across a shape. Its **stops** set colors at selected positions. Bringing two stops closer makes the transition sharper.
- A **transform** moves shapes together. A highlight anchored to the moving rim follows the rim through travel.

[Vector artwork loading](../../src/ivory/vector-artwork.ts) turns each SVG pose into an image. The [compositor](../../src/ivory/artwork.ts) combines the key images with the background, cavities and shadows. The [display](../../src/ivory/display.ts) fits the result to the screen. If a seam only appears at one fitted width, compare another width and the native image before changing the path.

## Worked example — keep a rim straight

Find `asRimReflections` and follow its call to `frontRimStrip`. The middle of the rim spans many columns. Its vertical gradient describes the dark face, bright crest and shadow below. Across the straight section, the crest should sit at the same height in every column.

Suppose the PNG is slightly brighter in a few places. Drawing a separate sliver for each column can improve the pixel score while making the crest look wavy in motion. **Prefer one continuous strip when the extra detail is barely visible.** Use a broad, soft reflection if the light genuinely varies across the strip. Keep the geometry straight.

| What you see | First thing to try |
| --- | --- |
| The whole crest sits too high or low | Check its offset from the moving rim. |
| The crest is too sharp | Spread the stops on either side of the bright band slightly. |
| Only the curved end has a visible seam | Inspect the corner’s overlap and opacity where it meets the strip. Preserve the straight section. |
| A single pose flashes | Compare the neighboring poses for a jump in position, opacity or rounding. |
| A few pixels differ only at 3× | Keep the simpler drawing. |

Change one thing at a time. For a practice exercise, save the starting value, slightly widen the bright band in `frontRimStrip`, and replay the same sequence. Notice whether the band gets softer or its center shifts. Check other keys that share the helper. Restore just your experimental edit if it does not help.

## Decide whether to keep the edit

Compare **PNG, previous SVG and revised SVG** at the same depth. Judge normal fitted size and native 1× first. Use a 3× crop to explain a visible problem. If useful, lightly blur identical copies of the crops to compare broad shading. Always inspect the original edges and motion separately. Blur can hide a broken seam.

Watch all 21 poses in both directions. Check protected areas, transparency and hits. Use the [full keyboard comparison](http://127.0.0.1:5173/demo/ivory-interiors.html?study=full) to see whether a repeated detail draws attention. Stop when the feature looks natural and stable. If two versions look equally good, keep the one with fewer shapes and simpler motion.

For a changed region, run the [Ivory verification commands](../../skills/ivory-study/SKILL.md#verify-the-change) on the final candidate. Record the visible outcome, commands, results and any remaining issue in [the handoff](../../PROJECT_STATE.md). Keep captures and reference artwork local.

## Start a short agent session

Use the [reusable prompt](../../prompts/06-workflow/ivory-visual-refinement.md) with one region and any constraints. For example,

```text
Execute packages/keyboard/prompts/06-workflow/ivory-visual-refinement.md
Review A♯4’s left corner through press and release, starting at frame 18.
Preserve the straight rim, x = 27 and previous corrections.
If the corner already looks natural in motion, leave it unchanged.
```
