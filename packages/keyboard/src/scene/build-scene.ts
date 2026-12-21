import type { normalizeConfig } from '../config/normalize.js';
import type { KeyboardLayout } from '../geometry/layout.js';
import { createFrontProjection } from '../geometry/front-perspective.js';
import type { FrontProjection } from '../geometry/front-perspective.js';
import { formatNote } from '../notes/notation.js';
import type { PressedMode } from '../config/decorations.js';
import { buildDecorations, buildIndicator, clipSlot, visibleFace } from './key-decorations.js';
import type { Bounds } from './key-decorations.js';
import type { KeyKind } from '../notes/notation.js';

import type { KeyGradient, ResolvedAppearance } from '../skins/appearance.js';
import { isIvorySkin, ivoryAnimatedNotes, ivoryHeight, ivoryKeyBounds, ivoryRanges, ivoryWidth } from './ivory-study.js';
import type { IvoryArtwork, IvoryScene } from './ivory-study.js';

const gradientSlots = { white: 'white-gradient', black: 'black-gradient' } as const;
const edgeSlots = { white: 'white-edge', black: 'black-edge' } as const;
const frontFaceSlots = { white: 'white-front-face', black: 'black-front-face' } as const;
const frontFaceStops = {
  white: [
    { offset: 0, color: '#ffffff73' },
    { offset: 0.16, color: '#fff8e943' },
    { offset: 0.45, color: '#a18b6b52' },
    { offset: 1, color: '#70513c8c' },
  ],
  black: [
    { offset: 0, color: '#c1b6a952' },
    { offset: 0.22, color: '#746d6d69' },
    { offset: 1, color: '#16141d70' },
  ],
} as const satisfies Readonly<Record<KeyKind, KeyGradient['stops']>>;
type EdgeSlot = typeof edgeSlots[KeyKind];
type FrontFaceSlot = typeof frontFaceSlots[KeyKind];
type GradientSlot = typeof gradientSlots[KeyKind] | EdgeSlot | FrontFaceSlot;
export type DefinitionSlot = GradientSlot | 'black-shadow' | ReturnType<typeof clipSlot>;
type ScenePaint = string | Readonly<{ slot: GradientSlot }>;

export type SceneDefinition = Readonly<
  | { slot: GradientSlot; kind: 'gradient'; direction: 'down' | 'right' | 'up'; stops: KeyGradient['stops'] }
  | { slot: 'black-shadow'; kind: 'shadow'; horizontal: boolean; opacity: number }
  | { slot: ReturnType<typeof clipSlot>; kind: 'clip'; bounds: readonly Bounds[] }
>;

export interface KeyboardScene {
  readonly width: number;
  readonly height: number;
  readonly projection?: FrontProjection;
  readonly ivory?: IvoryScene;
  readonly label: string;
  readonly description: string | undefined;
  readonly decorative: boolean;
  readonly background: string;
  readonly definitions: readonly SceneDefinition[];
  readonly appearance: ResolvedAppearance;
  readonly pressedMode: PressedMode;
  readonly keys: readonly SceneKey[];
}

type LayoutKey = KeyboardLayout['keys'][number];

interface KeyFrontFace {
  readonly bounds: Bounds;
  readonly radius: number;
  readonly slot: FrontFaceSlot;
  readonly pressedTransform: string;
}

export type SceneKey = LayoutKey & Readonly<KeyPresentation> & {
  readonly stroke: string;
  readonly strokeWidth: number;
  readonly cornerRadius: number;
  readonly shadow: boolean;
  readonly edgeSlot: EdgeSlot | undefined;
  readonly frontFace: KeyFrontFace | undefined;
  readonly indicator: ReturnType<typeof buildIndicator>;
  readonly decorations: ReturnType<typeof buildDecorations>;
};

export interface KeyPresentation {
  pressed: boolean;
  fill: ScenePaint;
  indicatorDisplay: 'inline' | 'none';
  edgeDisplay: 'inline' | 'none';
}

export function keyPresentation(
  kind: KeyKind, appearance: ResolvedAppearance, pressed: boolean, mode: PressedMode,
): KeyPresentation {
  const paint = appearance[kind];
  const pressedPaint = kind === 'white' ? appearance.pressedWhite : appearance.pressedBlack;
  const usePressedFill = pressed && mode !== 'indicator';
  return {
    pressed,
    fill: usePressedFill ? pressedPaint ?? appearance.pressed
      : typeof paint === 'string' ? paint : Object.freeze({ slot: gradientSlots[kind] }),
    indicatorDisplay: pressed && mode !== 'color' ? 'inline' : 'none',
    edgeDisplay: usePressedFill && !appearance.edgeLighting?.pressed[kind] ? 'none' : 'inline',
  };
}

function buildFrontFace(key: LayoutKey, horizontal: boolean, cornerRadius: number): KeyFrontFace | undefined {
  const { x, y, width, height } = key.bounds;
  const pitch = horizontal ? width : height;
  const depth = horizontal ? height : width;
  const inset = Math.max(pitch * 0.035, cornerRadius);
  if (inset >= pitch / 2) return;
  const breadth = pitch - 2 * inset;
  // Give the shorter black key a deeper bevel so its travel reads at full-keyboard scale.
  const thickness = depth * (key.kind === 'white' ? 0.08 : 0.12);
  const front = (horizontal ? y : x) + depth * 0.993;
  // Compress the visible front face toward the front of the key to suggest lever travel.
  const pressedScale = 0.3;
  const offset = front * (1 - pressedScale);
  return Object.freeze({
    bounds: Object.freeze(horizontal
      ? { x: x + inset, y: front - thickness, width: breadth, height: thickness }
      : { x: front - thickness, y: y + inset, width: thickness, height: breadth }),
    radius: Math.min(cornerRadius, thickness / 3, breadth / 3),
    slot: frontFaceSlots[key.kind],
    pressedTransform: horizontal ? `matrix(1 0 0 ${pressedScale} 0 ${offset})`
      : `matrix(${pressedScale} 0 0 1 ${offset} 0)`,
  });
}

/** The frozen layout already supplies identity, bounds and stacking order. */
export function buildScene(
  config: ReturnType<typeof normalizeConfig>,
  layout: KeyboardLayout,
  appearance: ResolvedAppearance,
  pressed?: Pick<ReadonlySet<number>, 'has'>,
  artwork?: IvoryArtwork,
): KeyboardScene {
  const { from, to } = config.range;
  const first = formatNote(from, config.notation);
  const last = formatNote(to, config.notation);
  const notes = from === to ? first : `${first} to ${last}`;
  const horizontal = layout.orientation === 'horizontal';
  const projection = config.view === 'front-perspective' ? createFrontProjection(layout.width, layout.height) : undefined;
  const materialRange = ivoryRanges[artwork?.range ?? 'octave'];
  const { whiteKeyWidth, blackKeyWidth, blackKeyHeight } = config.sizing;
  const matchesStudy = config.skin === 'realistic' && layout.height === ivoryHeight
    && whiteKeyWidth === ivoryWidth / 7 && blackKeyWidth === 116 && blackKeyHeight === 466;
  const ivory = artwork && pressed && (isIvorySkin(config.skin) || matchesStudy) && horizontal && !projection
    && from === materialRange.from && to === materialRange.to
    ? Object.freeze({ artwork, width: materialRange.width, pressed: Object.freeze(ivoryAnimatedNotes(artwork.range).map(note => pressed.has(note))) }) : undefined;
  const visualKeys = ivory ? layout.keys.map(key => {
    const bounds = ivoryKeyBounds.get(key.note);
    return bounds ? { ...key, bounds: { ...bounds, x: bounds.x - materialRange.origin } } : key;
  }) : layout.keys;
  const definitions: SceneDefinition[] = [];
  for (const kind of ['white', 'black'] as const) {
    const paint = appearance[kind];
    if (typeof paint !== 'string') {
      definitions.push(Object.freeze({
        slot: gradientSlots[kind], kind: 'gradient', direction: horizontal ? 'down' : 'right', stops: paint.stops,
      }));
    }
    const edge = appearance.edgeLighting?.[kind];
    if (edge) {
      definitions.push(Object.freeze({
        slot: edgeSlots[kind], kind: 'gradient', direction: horizontal ? 'right' : 'up', stops: edge.stops,
      }), Object.freeze({
        slot: frontFaceSlots[kind], kind: 'gradient', direction: horizontal ? 'down' : 'right', stops: frontFaceStops[kind],
      }));
    }
  }
  if (appearance.blackKeyShadow > 0) {
    definitions.push(Object.freeze({
      slot: 'black-shadow', kind: 'shadow', horizontal, opacity: appearance.blackKeyShadow,
    }));
  }

  const neighbors = new Map(visualKeys.map(key => [key.note, key]));
  const keys = visualKeys.map(key => Object.freeze({
    ...key,
    ...keyPresentation(key.kind, appearance, pressed?.has(key.note) ?? false, config.pressedMode),
    stroke: appearance.boundary,
    strokeWidth: appearance.strokeWidth,
    cornerRadius: appearance.cornerRadius,
    shadow: key.kind === 'black' && appearance.blackKeyShadow > 0,
    edgeSlot: appearance.edgeLighting?.[key.kind] ? edgeSlots[key.kind] : undefined,
    frontFace: appearance.edgeLighting?.[key.kind] ? buildFrontFace(key, horizontal, projection ? 0 : appearance.cornerRadius) : undefined,
    indicator: buildIndicator(key, config, horizontal, projection ? (key.kind === 'white' ? 0.73 : 0.65) : undefined),
    decorations: buildDecorations(key, config, horizontal),
  }));
  for (const key of keys) {
    const { decorations } = key;
    if (projection || decorations.highlights.length || decorations.labels.length || decorations.overlays.length) {
      definitions.push(Object.freeze({ slot: clipSlot(key.note), kind: 'clip', bounds: visibleFace(key, neighbors, horizontal) }));
    }
  }

  return Object.freeze({
    width: ivory?.width ?? layout.width,
    height: projection?.height ?? layout.height,
    ...(projection && { projection }),
    ...(ivory && { ivory }),
    label: config.accessibility.label ?? `${projection ? 'Front perspective' : horizontal ? 'Horizontal' : 'Vertical'} piano keyboard, ${notes}`,
    description: config.accessibility.description,
    decorative: config.accessibility.decorative ?? false,
    background: appearance.background,
    appearance,
    pressedMode: config.pressedMode,
    definitions: Object.freeze(definitions),
    keys: Object.freeze(keys),
  });
}
