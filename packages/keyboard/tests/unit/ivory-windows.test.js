import { expect, it } from 'vitest';
import { errors, scan } from '../artifacts/ivory-windows.mjs';

function frame(width, height, x, y, size, offset = 0) {
  const ref = new Uint8ClampedArray(width * height * 4);
  const svg = ref.slice();
  for (let j = y; j < y + size; j++) for (let i = x; i < x + size; i++) {
    svg[(j * width + i) * 4] = 90;
  }
  return { current: errors(ref, svg, width), shift: () => offset };
}

it('finds a small moving blemish across grid boundaries and groups repeated peaks', () => {
  const frames = [frame(67, 45, 2, 2, 4), frame(67, 45, 2, 16, 4, 14)];
  expect(frames[0].current(0, 0, 67, 45)).toBeLessThan(1);
  const { spots, peaks } = scan(frames, 67, 45, 1);
  expect(peaks.map(p => p.size)).toEqual([4, 8, 16, 32]);
  expect(spots[0]).toMatchObject({ x: 2, y: 2, value: 30, halfPeakCount: 2 });
  expect(spots[0].travel[1].y).toBe(16);
  expect(spots).toHaveLength(1);
});

it('includes the last pixel, scales small windows and reports only increases', () => {
  const f = frame(17, 9, 15, 7, 2);
  expect(scan([{ ...f, before: () => 10 }], 17, 9, 0.4, true).spots[0])
    .toMatchObject({ x: 15, y: 7, size: 2, value: 20 });
  expect(scan([{ ...f, before: f.current }], 17, 9, 1, true).spots).toEqual([]);
  expect(scan([{ ...f, before: () => 31 }], 17, 9, 1, true).spots).toEqual([]);
});

it('keeps a single-frame spike and up to five separated findings', () => {
  const empty = { current: () => 0, shift: () => 0 };
  const spike = { ...empty, current: (x, y, size) => size === 4 && x % 20 === 0 ? x + 1 : 0 };
  const { spots } = scan([empty, spike, empty], 104, 4, 1);
  expect(spots.map(s => s.x)).toEqual([100, 80, 60, 40, 20]);
  expect(spots[0]).toMatchObject({ pose: 1, halfPeakCount: 1 });
});

it('reports a local increase even when the overall error falls', () => {
  const f = { ...frame(32, 32, 10, 6, 4), before: () => 5 };
  expect(f.current(0, 0, 32)).toBeLessThan(f.before());
  const { peaks } = scan([f], 32, 32, 1, true);
  expect(peaks[0]).toEqual({ size: 4, peak: 25, x: 10, y: 6, pose: 0 });
  expect(peaks[3]).toEqual({ size: 32, peak: 0 });
});
