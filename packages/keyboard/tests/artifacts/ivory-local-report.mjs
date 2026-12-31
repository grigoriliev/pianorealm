import { loadIvoryArtwork } from '../../src/ivory/artwork.js';
import { readBundledIvoryAsset as read } from '../../src/ivory/bundled-assets.js';
import { loadVectorIvoryArtwork } from '../../src/ivory/vector-artwork.js';
import { loadVectorIvoryArtwork as loadPrevious } from '../../src/ivory/vector-artwork.ts?before';
import { svgPoseAt } from '../../src/ivory/vector-keys.js';
import { ivoryAnimatedNotes, ivoryBlackKeys, ivoryHeight, ivoryKeyBounds, ivoryLastFrame, ivoryWidth } from '../../src/scene/ivory-study.js';
import { errors, scan } from './ivory-windows.mjs';

function surface(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d', { willReadFrequently: true });
}

function pixels(canvas) {
  return canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
}

function compare(images, blur = false) {
  const data = images.map(image => {
    if (!blur) return pixels(image);
    const ctx = surface(image.width, image.height);
    ctx.filter = 'blur(1px)';
    ctx.drawImage(image, 0, 0);
    return pixels(ctx.canvas);
  });
  const scores = data.slice(1).map(d => errors(data[0], d, images[0].width));
  return { current: scores.pop(), before: scores.pop() };
}

function heatmap(frame, width, height, regression, spot) {
  const ctx = surface(width, height);
  const image = ctx.createImageData(width, height);
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i += 4) {
    const value = frame.current(x, y, 1) - (regression ? frame.before(x, y, 1) : 0);
    image.data.set([value * 8, value * 3, value, 255], i);
  }
  ctx.putImageData(image, 0, 0);
  ctx.strokeStyle = '#00ffff';
  ctx.strokeRect(spot.x - 1.5, spot.y - 1.5, spot.size + 3, spot.size + 3);
  return ctx.canvas;
}

function imageRow(images, x, y, w, h, zoom) {
  const ctx = surface((w * zoom + 4) * images.length - 4, h * zoom);
  ctx.imageSmoothingEnabled = false;
  images.forEach((image, i) => ctx.drawImage(image, x, y, w, h, i * (w * zoom + 4), 0, w * zoom, h * zoom));
  return `<img width="${ctx.canvas.width}" alt="Comparison at ${zoom}×" src="${ctx.canvas.toDataURL()}">`;
}

const fmt = n => n.toFixed(2);
function section(frames, width, height, result, regression) {
  const peaks = result.peaks.map(p => p.peak
    ? `${p.size} px → ${fmt(p.peak)} at (${p.x}, ${p.y}), pose ${p.pose}`
    : `${p.size} px → 0`);
  let html = `<h3>${regression ? 'Increases over previous error' : 'Current error'}</h3>
    <p>Peak by window · ${peaks.join(' · ')}</p>`;
  if (!result.spots.length) return html + '<p>No positive differences.</p>';
  for (const spot of result.spots) {
    const { x, y, size, pose, value, travel, halfPeakCount } = spot;
    const frame = frames[pose];
    const map = heatmap(frame, width, height, regression, spot);
    const images = [...frame.images, map];
    const w = Math.min(width, 80), h = Math.min(height, 56);
    const left = Math.max(0, Math.min(width - w, Math.floor(x + (size - w) / 2)));
    const top = Math.max(0, Math.min(height - h, Math.floor(y + (size - h) / 2)));
    const change = regression ? ' (' + fmt(travel[pose].before) + ' → ' + fmt(travel[pose].current) + ')' : '';
    const nearby = travel.map((t, i) => Math.abs(i - pose) <= 1 ? i + ' → ' + fmt(t.value) : '').filter(Boolean);
    html += `<article><b>Pose ${pose} · (${x}, ${y}) · ${size}×${size} · ${fmt(value)}${change}</b>
      <p>${nearby.join(' · ')} · At least half the peak in ${halfPeakCount} of ${frames.length} poses</p>
      ${imageRow(images, left, top, w, h, 1)}${imageRow(images, left, top, w, h, 3)}
      <details><summary>Whole region and estimated motion</summary>
      ${imageRow(images, 0, 0, width, height, 1)}
      <p>${travel.map((t, i) => i + ' → ' + fmt(t.value)).join(' · ')}</p></details></article>`;
  }
  return html;
}

function render(artworks, options, region, width) {
  const { note, held } = options;
  const scale = width / ivoryWidth;
  const height = Math.round(ivoryHeight * scale);
  const [x, y, w, h] = region;
  const left = Math.floor(x * scale), top = Math.floor(y * height / ivoryHeight);
  const cw = Math.ceil((x + w) * scale) - left, ch = Math.ceil((y + h) * height / ivoryHeight) - top;
  const black = ivoryBlackKeys.some(k => k.note === note);
  const rest = svgPoseAt(0);
  const anchors = black ? ['blackBack', 'rim', 'capEnd'] : ['whiteBack', 'shoulder', 'lip', 'toe'];
  const frames = [];
  const regional = [];
  function draw(i) {
    const depths = ivoryAnimatedNotes('octave').map(n => n === note ? i : held.includes(n) ? ivoryLastFrame : 0);
    return artworks.map(art => {
      const ctx = surface(cw, ch);
      ctx.drawImage(art.composite(depths), -left, -top, width, height);
      return ctx.canvas;
    });
  }
  for (let i = 0; i <= ivoryLastFrame; i++) {
    const images = draw(i);
    const raw = compare(images);
    const blurred = compare(images, true);
    const pose = svgPoseAt(i);
    const shift = row => {
      const distance = a => Math.abs(rest[a] * scale - (top + row));
      const anchor = anchors.reduce((a, b) => distance(a) < distance(b) ? a : b);
      return Math.round((pose[anchor] - rest[anchor]) * scale);
    };
    frames.push({ images, ...raw, shift });
    regional.push({
      current: raw.current(0, 0, cw, ch), before: raw.before?.(0, 0, cw, ch),
      blurred: blurred.current(0, 0, cw, ch), blurredBefore: blurred.before?.(0, 0, cw, ch),
    });
  }
  const returnDifferences = [];
  for (let i = ivoryLastFrame - 1; i >= 0; i--) {
    draw(i).forEach((image, column) => {
      const first = pixels(frames[i].images[column]);
      if (pixels(image).some((v, j) => v !== first[j])) returnDifferences.push({ pose: i, column });
    });
  }
  const means = {};
  for (const field of Object.keys(regional[0])) {
    if (regional[0][field] !== undefined) means[field] = regional.reduce((sum, r) => sum + r[field], 0) / regional.length;
  }
  const absolute = scan(frames, cw, ch, scale);
  const regression = options.compare ? scan(frames, cw, ch, scale, true) : undefined;
  document.body.insertAdjacentHTML('beforeend', `<h2>${width} px octave · crop (${left}, ${top}) · ${cw}×${ch}</h2>
    <p>Press and release · ${returnDifferences.length ? returnDifferences.length + ' differing crops (see scores.json)' : 'identical crops'}</p>
    <p>Regional means · ${Object.entries(means).map(([field, n]) => field + ' ' + fmt(n)).join(' · ')}</p>
    ${section(frames, cw, ch, absolute, false)}${regression ? section(frames, cw, ch, regression, true) : ''}`);
  return { width, height, crop: [left, top, cw, ch], means, regional, returnDifferences, absolute, regression };
}

window.compareIvory = async options => {
  const { note, held, key, compare } = options;
  const bounds = ivoryKeyBounds.get(note);
  const [x, y, w, h] = options.region ?? [0, 0, bounds.width, bounds.height];
  if (!w || !h || x + w > bounds.width || y + h > bounds.height) throw Error('Region must fit the native key bounds');
  const region = [bounds.x + x, bounds.y + y, w, h];
  document.head.innerHTML = `<meta charset="utf-8"><title>Ivory · ${key}</title>
    <style>body{font:16px/1.5 system-ui;background:#1a1b20;color:#eee;margin:2em auto;max-width:1050px}
    article{border-top:1px solid #676777;padding:1em 0}img{display:block;margin:10px 0}
    summary,h2{color:#ffd994}summary{cursor:pointer}p{color:#c6c8d0}</style>`;
  document.body.innerHTML = `<h1>Ivory · ${key} · poses 0–${ivoryLastFrame}</h1>
    <p>Native key region (${[x, y, w, h].join(', ')}) · Held MIDI notes ${held.join(', ') || 'none'} · DPR 1</p>
    <p>PNG · ${compare ? 'previous SVG · ' : ''}current SVG · heatmap (brighter means larger error, cyan marks the window).
    Each crop appears at 1× and 3×. Coordinates start at the top left of the region in each raster.
    Scores are mean absolute RGB differences per channel. Inspect motion before editing.</p>`;
  const artworks = [];
  try {
    for (const load of [loadIvoryArtwork, ...(compare ? [loadPrevious] : []), loadVectorIvoryArtwork]) {
      artworks.push(await load(document, 'octave', read));
    }
    return { ...options, browser: navigator.userAgent, region, renders: [ivoryWidth, 576].map(width => render(artworks, options, region, width)) };
  } finally {
    for (const art of artworks) art.dispose();
  }
};
