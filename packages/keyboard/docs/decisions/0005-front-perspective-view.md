# 0005 — Front perspective view

**Status** — Accepted for horizontal Realistic

The one-octave playground study verified visible front-face travel and scriptless SVG export. The public option `view: 'front-perspective'` shares the existing configuration pipeline for mounted and static rendering. It is valid with horizontal Realistic across the supported MIDI ranges. The default is `'top-down'`. Incompatible combinations are rejected atomically, so callers can switch the view and skin or orientation in one `setOptions()` call.

The camera uses intrinsic keyboard coordinates, with 94% rear width and 58% display depth. Both outputs use projected SVG polygons and the established Realistic paints. Key faces travel in logical space and then project through the same camera. Mounted animation updates only moving faces. Standalone SVG contains the selected endpoints. Labels remain upright and decorations use projected key clips.

A-03’s logical layout and A-09’s half-open bounds and black precedence still govern note identity. Front perspective hit testing undoes the SVG screen transform and then the camera. The camera is fixed to the keyboard during scrolling and fitting.

Vertical Front perspective, other skins, and adjustable camera calibration require follow-up evidence. The rollout tests cover view switching, projected hits, labels and clips, rapid reversal, reduced motion, disconnected mounts, and scriptless export. Anki Desktop 26.09.3 on Debian verified one-octave animation, projected hits, and offline SVG in its reviewer. [Verified scope](../../PROJECT_STATE.md#front-perspective-in-anki-desktop)
