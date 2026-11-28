import type { KeyboardLayout } from './layout.js';

export function validatePoint(x: number, y: number): void {
  if (typeof x !== 'number' || typeof y !== 'number') {
    throw new TypeError('Point coordinates must be numbers');
  }
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    throw new RangeError('Point coordinates must be finite');
  }
}

function contains(value: number, start: number, length: number, roundoff: number): boolean {
  const end = start + length;
  if (roundoff) {
    const tolerance = Math.min(roundoff, length / 4);
    if (Math.abs(value - start) <= tolerance) return true;
    if (Math.abs(value - end) <= tolerance) return false;
  }
  return value >= start && value < end;
}

/** Find the topmost key at a logical point, accounting for inverse camera roundoff when needed. */
export function findNoteAtPoint(layout: KeyboardLayout, x: number, y: number, projected = false): number | null {
  validatePoint(x, y);
  if (x < 0 || x >= layout.width || y < 0 || y >= layout.height) {
    return null;
  }

  const pitchRoundoff = projected ? layout.width * Number.EPSILON * 8 : 0;
  const depthRoundoff = projected ? layout.height * Number.EPSILON * 8 : 0;
  for (let index = layout.keys.length - 1; index >= 0; index--) {
    const { note, bounds } = layout.keys[index];
    if (contains(x, bounds.x, bounds.width, pitchRoundoff) &&
        contains(y, bounds.y, bounds.height, depthRoundoff)) {
      return note;
    }
  }
  return null;
}
