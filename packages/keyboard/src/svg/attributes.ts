import { clipSlot } from '../scene/key-decorations.js';
import type { DecorationLayer } from '../scene/key-decorations.js';
import type { SvgAttributes, SvgNode } from './node.js';
import { definitionId, definitionReference } from './identifiers.js';
import type { KeyboardScene, KeyPresentation, SceneKey } from '../scene/build-scene.js';
import { projectedFace, projectedKeyBounds } from '../geometry/front-perspective.js';
import type { FrontProjection } from '../geometry/front-perspective.js';

export const SVG_NS = 'http://www.w3.org/2000/svg';

export interface Viewport {
  readonly width: number;
  readonly height: number;
}

export function fixedViewport(intrinsicSize: Viewport, sizing: Partial<Viewport>): Viewport {
  return {
    width: sizing.width ?? intrinsicSize.width,
    height: sizing.height ?? intrinsicSize.height,
  };
}

export function viewportAttributes({ width, height }: Viewport) {
  if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
    throw new RangeError('SVG viewport dimensions must be positive and finite');
  }
  return { width, height };
}

// Only these closed attribute sets are materialized by the output adapters.
// Property order defines the serializer's attribute order.
export function rootAttributes(scene: KeyboardScene) {
  return {
    viewBox: `0 0 ${scene.width} ${scene.height}`,
    preserveAspectRatio: 'xMidYMid meet',
    display: 'block',
    overflow: 'hidden',
  };
}

export function accessibilityAttributes(scene: KeyboardScene, prefix: string): SvgAttributes {
  if (scene.decorative) return { 'aria-hidden': 'true' };
  return {
    role: 'img', 'aria-label': scene.label,
    ...(scene.description === undefined ? {} : { 'aria-describedby': definitionId(prefix, 'description') }),
  };
}

export const accessibilityAttributeNames = ['role', 'aria-label', 'aria-describedby', 'aria-hidden'] as const;

export function describeAccessibility(scene: KeyboardScene, prefix: string): SvgNode | undefined {
  if (scene.decorative || scene.description === undefined) return;
  return { name: 'desc', attributes: { id: definitionId(prefix, 'description') }, text: scene.description };
}

export function backgroundAttributes(scene: KeyboardScene) {
  return { x: 0, y: 0, width: scene.width, height: scene.height, fill: scene.background };
}

export function describeBackground(scene: KeyboardScene): SvgNode {
  const { x, y, width, height, fill } = backgroundAttributes(scene);
  return scene.projection
    ? { name: 'polygon', attributes: { points: scene.projection.quad({ x, y, width, height: scene.projection.depth }), fill } }
    : { name: 'rect', attributes: { x, y, width, height, fill } };
}

export function keyAttributes(key: SceneKey, prefix: string) {
  const { x, y, width, height } = key.bounds;
  return {
    'data-note': key.note,
    x, y, width, height,
    ...keyStyleAttributes(key, prefix),
  };
}

export function describeKeyBody(key: SceneKey, prefix: string, projection?: FrontProjection): SvgNode {
  if (!projection) return { name: 'rect', attributes: keyAttributes(key, prefix) };
  const { rx: _radius, ...style } = keyStyleAttributes(key, prefix);
  return {
    name: 'polygon',
    attributes: {
      'data-note': key.note, points: projection.quad(projectedKeyBounds(key.bounds, key.kind)),
      ...style, 'stroke-linejoin': 'round',
    },
  };
}

export function fillAttribute(key: KeyPresentation, prefix: string): string {
  return typeof key.fill === 'string' ? key.fill : definitionReference(prefix, key.fill.slot);
}

export function keyStyleAttributes(key: SceneKey, prefix: string) {
  return {
    fill: fillAttribute(key, prefix),
    stroke: key.stroke,
    'stroke-width': key.strokeWidth,
    rx: key.cornerRadius,
    filter: key.shadow ? definitionReference(prefix, 'black-shadow') : 'none',
  };
}

export function describeKeyEdge(key: SceneKey, prefix: string, projection?: FrontProjection): SvgNode | undefined {
  if (!key.edgeSlot) return;
  return {
    name: projection ? 'polygon' : 'rect',
    attributes: {
      ...(projection ? { points: projection.quad(projectedKeyBounds(key.bounds, key.kind)) } : { ...key.bounds, rx: key.cornerRadius }),
      fill: definitionReference(prefix, key.edgeSlot),
      display: key.edgeDisplay, 'pointer-events': 'none', 'aria-hidden': 'true', 'data-key-edge': '',
    },
  };
}

export function frontFaceTransform(pressed: boolean, pressedTransform: string): string {
  return pressed ? pressedTransform : 'matrix(1 0 0 1 0 0)';
}

export function describeKeyFrontFace(key: SceneKey, prefix: string, projection?: FrontProjection): SvgNode | undefined {
  const face = key.frontFace;
  if (!face) return;
  const fill = definitionReference(prefix, face.slot);
  return {
    name: projection ? 'polygon' : 'rect',
    attributes: {
      ...(projection ? { points: projectedFace(projection, key.bounds, key.kind, Number(key.pressed)), fill } : {
        ...face.bounds, rx: face.radius, fill, transform: frontFaceTransform(key.pressed, face.pressedTransform),
      }),
      display: key.edgeDisplay,
      'pointer-events': 'none', 'aria-hidden': 'true', 'data-key-front-face': '',
    },
  };
}

export function describeIndicator(key: SceneKey, prefix: string, projection?: FrontProjection): SvgNode {
  const { cx, cy, r, shape, ...paint } = key.indicator;
  const point = projection?.point(cx, cy);
  const x = point?.x ?? cx;
  const y = point?.y ?? cy;
  const radius = r * (point?.pitchScale ?? 1);
  const common = {
    ...paint, display: key.indicatorDisplay, 'pointer-events': 'none',
    'aria-hidden': 'true', 'data-pressed-indicator': '',
    ...(projection && { 'clip-path': definitionReference(prefix, clipSlot(key.note)) }),
  };
  return shape === 'circle'
    ? { name: 'circle', attributes: { cx: x, cy: y, r: radius, ...common } }
    : { name: 'rect', attributes: { x: x - radius, y: y - radius, width: radius * 2, height: radius * 2, ...common } };
}

function projectDecoration(node: SvgNode, projection: FrontProjection): SvgNode {
  const anchor = (node.name === 'g' ? node.children?.find(child => child.name === 'text') : node)?.attributes;
  if (!anchor) return node;
  const x = Number(anchor.cx ?? anchor.x);
  const y = Number(anchor.cy ?? anchor.y);
  if (node.name === 'rect') {
    const { x: _x, y: _y, width, height, ...paint } = node.attributes;
    return { name: 'polygon', attributes: { ...paint, points: projection.quad({ x, y, width: Number(width), height: Number(height) }) } };
  }
  const point = projection.point(x, y);
  // Keep circles and text upright at their projected anchors.
  const transform = `translate(${point.x} ${point.y}) scale(${point.pitchScale}) translate(${-x} ${-y})`;
  return { ...node, attributes: { ...node.attributes, transform } };
}

export function describeDecorationLayer(
  scene: KeyboardScene, layer: DecorationLayer, prefix: string,
): (SvgNode & { readonly children: readonly SvgNode[] }) | undefined {
  const keys = scene.keys.filter(key => key.decorations[layer].length).sort((a, b) => a.note - b.note);
  if (!keys.length) return;
  const projection = scene.projection;
  return {
    name: 'g',
    attributes: { 'data-layer': layer, 'pointer-events': 'none', 'aria-hidden': 'true' },
    children: keys.map(key => ({
      name: 'g',
      attributes: { 'data-decoration-note': key.note, 'clip-path': definitionReference(prefix, clipSlot(key.note)) },
      children: projection ? key.decorations[layer].map(node => projectDecoration(node, projection)) : key.decorations[layer],
    })),
  };
}
