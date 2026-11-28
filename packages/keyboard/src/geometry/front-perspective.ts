import type { KeyboardLayout } from './layout.js';
import type { KeyKind } from '../notes/notation.js';

type Bounds = KeyboardLayout['keys'][number]['bounds'];
const rearWidth = 0.94;
const narrowing = 1 - rearWidth;

export interface FrontProjection {
  readonly height: number;
  readonly depth: number;
  point(x: number, y: number): { x: number; y: number; pitchScale: number };
  unproject(x: number, y: number): { x: number; y: number } | null;
  quad(bounds: Bounds): string;
}

export function createFrontProjection(width: number, depth: number): FrontProjection {
  const height = depth / 2 + depth * 0.08;
  if (height <= 0) throw new RangeError('Front perspective requires a positive projected height');
  const center = width / 2;
  function point(x: number, y: number) {
    const longitudinal = y / depth;
    const pitchScale = rearWidth / (1 - narrowing * longitudinal);
    return { x: center + (x - center) * pitchScale, y: height * (longitudinal * pitchScale), pitchScale };
  }
  function unproject(x: number, y: number) {
    if (y < 0 || y >= height) return null;
    const fraction = y / height;
    const longitudinal = fraction / (rearWidth + narrowing * fraction);
    const left = point(0, longitudinal * depth).x;
    const right = point(width, longitudinal * depth).x;
    const roundoff = width * Number.EPSILON * 8;
    if (x < left - roundoff || x >= right - roundoff) return null;
    return {
      x: Math.max(0, center + (x - center) * ((1 - narrowing * longitudinal) / rearWidth)),
      y: longitudinal * depth,
    };
  }
  function quad({ x, y, width, height }: Bounds): string {
    const right = x + width;
    const front = y + height;
    return [point(x, y), point(right, y), point(right, front), point(x, front)]
      .map(vertex => `${vertex.x},${vertex.y}`).join(' ');
  }
  return { height, depth, point, unproject, quad };
}

export function projectedKeyBounds(bounds: Bounds, kind: KeyKind): Bounds {
  const inset = bounds.width * (kind === 'white' ? 0.03 : 1 / 60);
  const lip = bounds.height * 0.003;
  return { x: bounds.x + inset, y: bounds.y + lip, width: bounds.width - 2 * inset, height: bounds.height - 2 * lip };
}

export function projectedFace(projection: FrontProjection, bounds: Bounds, kind: KeyKind, travel: number): string {
  const face = projectedKeyBounds(bounds, kind);
  const height = bounds.height * (kind === 'white' ? 0.22 : 0.26) * (1 - 0.7 * travel);
  return projection.quad({ ...face, y: face.y + (face.height - height), height });
}
