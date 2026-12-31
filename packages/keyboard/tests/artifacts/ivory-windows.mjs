// Summed RGB error lets all window sizes share a single pass over each raster.
export function errors(reference, drawing, width) {
  const height = reference.length / (4 * width);
  if (reference.length !== drawing.length || !Number.isInteger(height)) throw Error('Raster dimensions differ');
  const stride = width + 1;
  const sums = new Float64Array(stride * (height + 1));
  for (let y = 0, i = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++, i += 4) {
      for (let c = i; c < i + 3; c++) row += Math.abs(reference[c] - drawing[c]);
      const j = y * stride + x + 1;
      sums[j + stride] = sums[j] + row;
    }
  }
  return (x, y, w, h = w) => {
    const a = y * stride + x;
    const b = a + h * stride;
    return (sums[b + w] - sums[b] - sums[a + w] + sums[a]) / (3 * w * h);
  };
}

function starts(length, size) {
  const points = [];
  for (let i = 0; i < length - size; i += Math.max(1, Math.floor(size / 2))) points.push(i);
  return [...points, length - size];
}

// Each frame supplies a mean error function and an estimated vertical displacement
// from rest. Score the actual grid first so motion estimates can't hide a peak.
export function scan(frames, width, height, scale, regression = false) {
  function score(frame, x, y, size) {
    return frame.current(x, y, size) - (regression ? frame.before(x, y, size) : 0);
  }
  const candidates = [];
  const peaks = [];
  const sizes = new Set([4, 8, 16, 32].map(n => Math.min(width, height, Math.max(1, Math.round(n * scale)))));
  for (const size of sizes) {
    const xs = starts(width, size);
    const ys = starts(height, size);
    let best = { size, peak: 0 };
    for (const x of xs) for (const y of ys) {
      let value = 0;
      let pose = 0;
      for (const [i, frame] of frames.entries()) {
        const next = score(frame, x, y, size);
        if (next > value) {
          value = next;
          pose = i;
        }
      }
      if (value > 0) {
        if (value > best.peak) best = { size, peak: value, x, y, pose };
        candidates.push({ x, y, size, pose, value, restY: y - frames[pose].shift(y + size / 2) });
      }
    }
    peaks.push(best);
  }
  const spots = [];
  for (const candidate of candidates.sort((a, b) => b.value - a.value)) {
    const { x, restY, size } = candidate;
    // Keep distinct features, even when a peak moves between overlapping windows.
    if (spots.some(s => Math.abs(x - s.x + (size - s.size) / 2) < (size + s.size) / 2 + 8 * scale
      && Math.abs(restY - s.restY + (size - s.size) / 2) < (size + s.size) / 2 + 8 * scale)) continue;
    const travel = frames.map((frame, i) => {
      const y = i === candidate.pose ? candidate.y
        : Math.max(0, Math.min(height - size, restY + frame.shift(restY + size / 2)));
      const current = frame.current(x, y, size);
      const before = frame.before?.(x, y, size);
      return { y, current, before, value: regression ? current - before : current };
    });
    spots.push({ ...candidate, travel, halfPeakCount: travel.filter(t => t.value >= candidate.value / 2).length });
    if (spots.length === 5) break;
  }
  return { peaks, spots };
}
