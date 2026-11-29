const el = id => document.getElementById(id);
const assert = (condition, message) => { if (!condition) throw new Error(message); };
let encodes = 0;
for (const method of ['toDataURL', 'toBlob']) {
  const encodePng = HTMLCanvasElement.prototype[method];
  HTMLCanvasElement.prototype[method] = function (...args) {
    encodes++;
    return encodePng.apply(this, args);
  };
}
window.ivoryEncodingCount = () => encodes;

function difference(actual, expected) {
  assert(actual.width === expected.width && actual.height === expected.height, 'Raster dimensions differ');
  const read = canvas => canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
  const a = read(actual);
  const b = read(expected);
  let pixels = 0;
  let max = 0;
  for (let i = 0; i < a.length; i += 4) {
    const delta = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]),
      Math.abs(a[i + 2] - b[i + 2]), Math.abs(a[i + 3] - b[i + 3]));
    if (delta) pixels++;
    max = Math.max(max, delta);
  }
  return { pixels, max };
}

function same(actual, expected, label) {
  const result = difference(actual, expected);
  assert(!result.pixels, label + ': mismatched pixels ' + JSON.stringify(result));
}

async function raster(xml) {
  const image = new Image();
  const src = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml' }));
  try {
    image.src = src;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    canvas.getContext('2d').drawImage(image, 0, 0);
    return canvas;
  } finally {
    URL.revokeObjectURL(src);
  }
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function pressTime(depth) {
  let low = 0;
  let high = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (low + high) / 2;
    if (smoothstep(mid) < depth) low = mid;
    else high = mid;
  }
  return high;
}

async function downloadText() {
  const before = encodes;
  const originalClick = HTMLAnchorElement.prototype.click;
  let timeout;
  try {
    const clicked = new Promise((resolve, reject) => {
      timeout = setTimeout(() => reject(new Error('SVG download timed out: ' + el('status').textContent)), 5000);
      HTMLAnchorElement.prototype.click = function () {
        if (this.download.endsWith('.svg')) resolve(this.href);
        else reject(new Error('Unexpected download filename: ' + this.download));
      };
    });
    el('download').click();
    assert(encodes === before + 1, 'the download encodes exactly one PNG');
    return await (await fetch(await clicked)).text();
  } finally {
    clearTimeout(timeout);
    HTMLAnchorElement.prototype.click = originalClick;
  }
}

async function exerciseIvory() {
  const files = new DataTransfer();
  for (const [name, content] of Object.entries(assets)) {
    files.items.add(new File([Uint8Array.from(atob(content), ch => ch.charCodeAt(0))], name, { type: 'image/png' }));
  }
  const params = new URLSearchParams(location.search);
  const rangeName = params.get('range') ?? 'octave';
  const bothBlack = rangeName === 'black-ends';
  const partial = bothBlack || rangeName === 'partial';
  const wide = rangeName === 'two-octaves';
  const full = rangeName === 'full';
  const nativeWidth = full ? 10868 : wide ? 2928 : bothBlack ? 844 : partial ? 632 : 1464;
  const origin = bothBlack ? 210 : partial ? 422 : 0;
  const range = full ? { from: 21, to: 108 }
    : partial ? { from: bothBlack ? 63 : 64, to: 66 } : { from: 60, to: wide ? 83 : 71 };
  const rangeNotes = Array.from({ length: range.to - range.from + 1 }, (_, index) => range.from + index);
  const buttonIds = { 63: 'leading-black', 64: 'white', 65: 'next-white', 66: 'black' };
  const buttonFor = note => buttonIds[note] ?? 'note-' + note;
  const rangeLabel = full ? 'A0–C8' : wide ? 'C4–B5' : bothBlack ? 'D♯4–F♯4' : partial ? 'E4–F♯4' : 'C4–B4';
  el('ivory-range').value = rangeName;
  const picker = el('artwork');
  picker.files = files.files;
  const preparedAt = performance.now();
  picker.dispatchEvent(new Event('change'));
  await customElements.whenDefined('reference-piano');
  const reference = el('reference');
  await reference.ready;
  if (partial) await reference.setRange(bothBlack ? 'D#4' : 'E4', 'F#4');
  if (wide) await reference.setRange('C4', 'B5');
  if (full) await reference.setRange('A0', 'C8');
  reference.setColor(null);
  const ref = reference.shadowRoot.querySelector('canvas');
  while (el('controls').disabled && picker.disabled) await new Promise(resolve => setTimeout(resolve, 20));
  assert(!el('controls').disabled, el('status').textContent);
  assert(encodes === 0, 'artwork loads without encoding any chords');
  const preparationMs = Math.round(performance.now() - preparedAt);

  const actual = el('octave').querySelector('svg');
  const canvas = el('ivory-canvas');
  const surface = canvas.getContext('2d');
  const isFittedRun = params.has('dpr');
  const cssWidth = isFittedRun ? (wide || full ? 759.5 : bothBlack ? 349.5 : partial ? 299.5 : 599.5) : nativeWidth;
  const realFrame = window.requestAnimationFrame.bind(window);
  const afterPaint = () => new Promise(resolve => realFrame(() => realFrame(resolve)));
  const dpr = Number(params.get('dpr') || 1);
  async function fit(width) {
    canvas.parentElement.style.width = width + 'px';
    reference.parentElement.style.width = Math.ceil(width) + 'px';
    reference.setKeyWidth(width * 209 / nativeWidth);
    await afterPaint();
    assert(devicePixelRatio === dpr && reference.dpr === dpr, 'expected device pixel ratio');
    assert(canvas.width === ref.width && canvas.height === ref.height,
      `expected backing-store size ${ref.width}×${ref.height}, got ${canvas.width}×${canvas.height}`);
  }
  await fit(cssWidth);
  async function setDepths(frames) {
    // Use Ivory's depth setter for each note and render the complete test pose once.
    const render = reference.render;
    reference.render = () => {};
    try {
      for (const note of rangeNotes) {
        const depth = (frames[note] ?? 0) / 20;
        if (reference.getKeyDepth(note) !== depth) await reference.setKeyDepth(note, depth);
      }
    } finally {
      reference.render = render;
    }
    reference.render();
  }
  async function compareNotes(frames, label) {
    await setDepths(frames);
    same(canvas, ref, label);
  }
  const compare = (white, black, label, leading = 0, nextWhite = 0) =>
    compareNotes({ 63: leading, 64: white, 65: nextWhite, 66: black }, label);
  await compare(0, 0, 'mounted rest');
  assert(!actual.querySelector('[data-ivory-texture]'), 'live Canvas needs no embedded SVG image');
  if (params.has('benchmark')) {
    document.body.dataset.pass = 'BENCH ' + JSON.stringify(await benchmarkIvory(canvas));
    return;
  }
  const liveFrameCounts = [];
  for (const target of isFittedRun ? [] : [20, 0]) {
    let count = 0;
    const draw = surface.drawImage;
    surface.drawImage = function (...args) { count++; return draw.apply(this, args); };
    el('white').click();
    await new Promise(resolve => setTimeout(resolve, 220));
    surface.drawImage = draw;
    await compare(target, 0, 'real animation endpoint ' + target);
    liveFrameCounts.push(count);
  }

  let now = performance.now();
  let handle = 0;
  const callbacks = new Map();
  performance.now = () => now;
  window.requestAnimationFrame = fn => { callbacks.set(++handle, fn); return handle; };
  window.cancelAnimationFrame = id => callbacks.delete(id);
  function step(ms) {
    now += ms;
    const batch = [...callbacks.values()];
    callbacks.clear();
    for (const fn of batch) fn(now);
  }
  assert(matchMedia('(prefers-reduced-motion: no-preference)').matches, 'animations unavailable');
  const press = 150 - 115 * 80 / 127;
  const animatedNotes = bothBlack ? [64, 66, 63, 65] : !partial && isFittedRun ? rangeNotes : [64, 66];
  const animatedButtons = animatedNotes.map(buttonFor);
  const singleNotes = full ? [21, 22, 23, 24, 60, 70, 71, 72, 73, 106, 107, 108] : animatedNotes;
  const motionSamples = wide || full ? [0, 5, 10, 15, 20] : Array.from({ length: 21 }, (_, index) => index);
  for (const note of singleNotes) {
    const button = buttonFor(note);
    const compareKey = (frame, label) => compareNotes({ [note]: frame }, label);
    el(button).click();
    let previous = 0;
    for (const frame of motionSamples) {
      const time = pressTime(frame / 20);
      step((time - previous) * press);
      previous = time;
      await compareKey(frame, button + ' press frame ' + frame);
    }
    step(1);
    el(button).click();
    previous = 0;
    for (const frame of [...motionSamples].reverse()) {
      const time = 1 - Math.sqrt(frame / 20);
      step((time - previous) * 110);
      previous = time;
      await compareKey(frame, button + ' release frame ' + frame);
    }
    step(1);
  }
  assert(encodes === 0, 'live travel needs no PNG encodes');

  if (isFittedRun) {
    // Observe one call from the playground's click handler to bind the actual public method.
    const prototype = IvoryTest.PianoKeyboard.prototype;
    const originalHit = prototype.getNoteAtPoint;
    let hit;
    prototype.getNoteAtPoint = function (x, y) {
      hit = originalHit.bind(this);
      return originalHit.call(this, x, y);
    };
    try {
      const bounds = canvas.getBoundingClientRect();
      actual.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: bounds.left - 1, clientY: bounds.top }));
    } finally {
      prototype.getNoteAtPoint = originalHit;
    }
    assert(hit, 'playground routes clicks through getNoteAtPoint');
    const hitPoints = [];
    const strips = [[399, 490], [611, 653], [772, 903]];
    const edges = [421, 422, 485, 628, 631, 632, 633, 778, 779, 786, 833, 840, 842, 888, 895];
    if (!partial && !full) {
      strips.push([0, 264], [344, 399], [950, 1160], [1200, 1464]);
      edges.push(0, 147, 210, 263, 369, 1006, 1054, 1122, 1223, 1260, 1339, 1464);
    }
    if (wide) {
      strips.push(...strips.map(([from, to]) => [from + 1464, to + 1464]), [1440, 1489]);
      edges.push(...edges.map(x => x + 1464), 1459, 1462, 1463, 1465, 1466, 1469);
    }
    if (bothBlack) {
      strips.push([350, 399]);
      edges.push(369, 370);
    }
    const fullSeams = full ? Array.from({ length: 8 }, (_, index) => 410 + index * 1464) : [];
    if (full) {
      strips.splice(0, strips.length, [0, 72], [nativeWidth - 72, nativeWidth]);
      edges.splice(0, edges.length, 0, 1, nativeWidth - 1, nativeWidth);
      for (const x of fullSeams) {
        strips.push([x - 22, x + 23]);
        edges.push(x - 2, x, x + 2);
      }
      for (const note of rangeNotes) {
        const key = reference.getKey(note);
        hitPoints.push([key.x + key.w / 2 + 0.25, key.kind === 'black' ? 230.25 : 540.25]);
      }
    }
    for (const y of [-0.3, 0.25, 1.25, 3.25, 12.25, 33.25, 95.25, 230.25, 350.25, 408.25,
      425.25, 429.25, 450.25, 465.25, 466.25, 540.25, 692.25, 715.25, 733.25, 747.25, 749.25, 750.3]) {
      for (const [from, to] of strips) {
        for (let x = from; x < to; x++) hitPoints.push([x + 0.25, y]);
      }
    }
    // Include both sides of thousands of native pixel boundaries across the cap and seams.
    for (const x of edges) {
      for (let y = 0; y < 750; y += 3) hitPoints.push([x - 0.05, y + 0.25], [x + 0.05, y + 0.25]);
    }
    const bareHost = document.createElement('div');
    Object.assign(bareHost.style, { position: 'absolute', left: '-2000px', top: '0' });
    document.body.appendChild(bareHost);
    const bare = new IvoryTest.PianoKeyboard({
      container: bareHost, skin: 'realistic', range,
      sizing: { mode: 'fixed', width: cssWidth, height: cssWidth * 750 / nativeWidth,
        whiteKeyWidth: 1464 / 7, whiteKeyHeight: 750, blackKeyWidth: 116, blackKeyHeight: 466 },
    });
    let logicalMismatches = 0;
    let hitSweeps = 0;
    function compareHits(label, compareBare = false) {
      const point = (bounds, x, y, width = bounds.width) => {
        const scale = width / nativeWidth;
        return [bounds.left + (x - origin) * scale, bounds.top + y * scale];
      };
      const masks = new Set();
      const seam = new Set();
      const actualBounds = canvas.getBoundingClientRect();
      const ivoryBounds = ref.getBoundingClientRect();
      const bareBounds = bareHost.querySelector('svg').getBoundingClientRect();
      for (const [x, y] of hitPoints) {
        const [clientX, clientY] = point(ivoryBounds, x, y, reference.cssWidth);
        const expected = reference.hit({ clientX, clientY })?.midi ?? null;
        const measured = hit(...point(actualBounds, x, y));
        assert(measured === expected, `${label} hit at ${x}, ${y}: got ${measured}, expected ${expected}`);
        if (compareBare && bare.getNoteAtPoint(...point(bareBounds, x, y)) !== expected) logicalMismatches++;
        masks.add(expected);
        if (wide && x >= 1440 && x < 1489) seam.add(expected);
      }
      const expectedNotes = [...rangeNotes, null];
      for (const note of expectedNotes) assert(masks.has(note), 'hit sweep covers ' + note);
      if (wide) {
        assert(seam.has(71) && seam.has(72) && seam.has(null), 'seam sweep covers B4, C5, and the photographed gap');
        assert(hit(...point(actualBounds, 1460.25, 540.25)) === 71
          && hit(...point(actualBounds, 1464.25, 540.25)) === null
          && hit(...point(actualBounds, 1470.25, 540.25)) === 72, 'B4–C5 gap stays inactive');
      }
      if (full) {
        for (const [index, x] of fullSeams.entries()) {
          const c = 24 + index * 12;
          assert(hit(...point(actualBounds, x - 12.75, 540.25)) === c - 1
            && hit(...point(actualBounds, x + 0.25, 540.25)) === null
            && hit(...point(actualBounds, x + 12.25, 540.25)) === c, 'full-range seam before MIDI ' + c);
        }
        assert(hit(...point(actualBounds, 25.25, 540.25)) === 21
          && hit(...point(actualBounds, nativeWidth - 25.25, 540.25)) === 108, 'A0 and C8 endpoint surfaces');
      }
      if (partial) assert(hit(...point(actualBounds, 923, 640)) === null, 'contextual G4 must be unplayable');
      if (bothBlack) {
        assert(hit(...point(actualBounds, 300, 640)) === null, 'contextual D4 must be unplayable');
        assert(hit(...point(actualBounds, 408, 230)) === 63, 'leading D♯4 cap');
      }
      assert(hit(actualBounds.left - 0.1, actualBounds.top) === null, 'outside Canvas on left');
      assert(hit(actualBounds.right, actualBounds.top) === null, 'outside Canvas on right');
      hitSweeps++;
    }
    compareHits('rest', true);
    assert(logicalMismatches > 0, 'the old rectangle results must differ on edge samples');
    async function compareExport(xml, label) {
      const nativeExport = await raster(xml);
      const scaledExport = document.createElement('canvas');
      scaledExport.width = ref.width;
      scaledExport.height = ref.height;
      scaledExport.getContext('2d').drawImage(nativeExport, 0, 0, ref.width, ref.height);
      if (full) nativeExport.width = 0;
      same(scaledExport, ref, label);
    }
    const depths = (notes, frame) => Object.fromEntries(notes.map(note => [note, frame]));
    if (!partial) {
      const chords = full ? [
        [21, 108],                       // A0 and C8
        [22, 23, 24, 25, 28],            // Lowest octave seam
        [47, 48, 59, 60, 64, 67],        // B2–C3 and B3–C4
        [69, 71, 72, 73],                // B4–C5 and neighboring caps
        [22, 49, 66, 85, 106],           // Black notes across the range
        [21, 71, 72, 106, 107, 108],     // B4–C5, B7–C8 and both endpoints
      ] : wide ? [
        [71, 72],                // Both sides of the B4–C5 seam
        [69, 72, 76],            // A minor across the join
        [60, 67, 72, 76, 79],    // Whites in both octaves
        [70, 71, 72, 73],        // Neighboring caps and whites across the seam
        [61, 66, 73, 78],        // Black caps in both octaves
        [60, 83],                // Both range endpoints
      ] : [
        [60, 64, 67],           // C major
        [62, 65, 69],           // D minor
        [61, 63, 66, 68, 70],   // All black keys
        [60, 61, 62, 63, 64],   // Adjacent whites and overlapping caps
        [65, 66, 67, 68, 69, 70, 71],
        [60, 71],               // Both octave endpoints
      ];
      for (const notes of chords) {
        const [first, ...later] = notes;
        el(buttonFor(first)).click();
        step(press / 2);
        for (const note of later) el(buttonFor(note)).click();
        step(press / 2 + 0.01);
        await compareNotes({ ...depths(later, 10), [first]: 20 }, 'staggered chord ' + notes);
        step(press / 2 + 1);
        await compareNotes(depths(notes, 20), 'held chord ' + notes);
        await compareExport(await downloadText(), 'offline octave chord ' + notes);
        el(buttonFor(first)).click();
        step(55);
        await compareNotes({ ...depths(later, 20), [first]: 5 }, 'independent release in chord ' + notes);
        el('release').click();
        step(111);
        await compareNotes({}, 'octave chord returns to rest');
      }
    }
    if (full) {
      for (const note of rangeNotes) el(buttonFor(note)).click();
      step(press / 2);
      await compareNotes(depths(rangeNotes, 10), 'all 88 keys half pressed');
      compareHits('all 88 keys half pressed');
      const pendingExport = downloadText();
      same(canvas, ref, 'dense export preserves the displayed mid-press frame');
      // Change the live selection and overwrite the native compositor while encoding is pending.
      el('release').click();
      step(111);
      await compareNotes({}, 'all 88 keys released during export');
      const denseSvg = await pendingExport;
      await setDepths(depths(rangeNotes, 20));
      await compareExport(denseSvg, 'pending export captures all 88 settled keys at the click');
      await compareNotes({}, 'live Canvas remains released after export');

      // Different pitch classes lead in each octave, so the same number of moving keys can have different shadows.
      const leading = rangeNotes.filter(note => note % 7 < 3);
      const trailing = rangeNotes.filter(note => note % 7 >= 3);
      for (const note of leading) el(buttonFor(note)).click();
      step(press / 2);
      for (const note of trailing) el(buttonFor(note)).click();
      step(press / 2 + 0.01);
      await compareNotes({ ...depths(leading, 20), ...depths(trailing, 10) }, 'staggered dense press');
      for (const note of leading) el(buttonFor(note)).click();
      step(55);
      await compareNotes({ ...depths(leading, 5), ...depths(trailing, 20) }, 'staggered dense release');
      el('release').click();
      step(111);
      await compareNotes({}, 'staggered dense chord returns to rest');

      const whites = rangeNotes.filter(note => reference.getKey(note).kind === 'white');
      const caps = rangeNotes.filter(note => note % 5 !== 0 && reference.getKey(note).kind === 'black');
      for (const note of whites) el(buttonFor(note)).click();
      step(press + 1);
      for (const note of caps) el(buttonFor(note)).click();
      step(press / 2);
      await compareNotes({ ...depths(whites, 20), ...depths(caps, 10) }, 'moving caps over held white columns');
      compareHits('moving caps over held white columns');
      const capExport = downloadText();
      el('release').click();
      step(111);
      await compareNotes({}, 'held whites and moving caps return to rest during export');
      await setDepths(depths([...whites, ...caps], 20));
      await compareExport(await capExport, 'offline mixed octave export during cap motion');
      await compareNotes({}, 'mixed octave export keeps the live release');
    }
    if (bothBlack) {
      el('white').click();
      step(press / 2);
      el('leading-black').click();
      step(press / 2 + 0.01);
      await compare(20, 0, 'E4 held, D♯4 half pressed', 10);
      el('black').click();
      step(press / 2 + 0.01);
      await compare(20, 10, 'E4 and D♯4 held, F♯4 half pressed', 20);
      step(press / 2 + 1);
      el('leading-black').click();
      step(55);
      await compare(20, 20, 'D♯4 releases with E4 and F♯4 held', 5);
      el('next-white').click();
      step(press + 1);
      await compare(20, 20, 'F4 held under the depressed F♯4 cap', 0, 20);
      el('black').click();
      step(55);
      await compare(20, 5, 'F♯4 releases beside the held F4', 0, 20);
      el('release').click();
      step(111);
      await compare(0, 0, 'staggered chord releases');

      el('animate').click();
      for (let state = 0; state < 2 ** animatedButtons.length; state++) {
        el('release').click();
        for (const [index, button] of animatedButtons.entries()) {
          if (state & (1 << index)) el(button).click();
        }
        await compare(state & 1 ? 20 : 0, state & 2 ? 20 : 0, 'settled chord ' + state,
          state & 4 ? 20 : 0, state & 8 ? 20 : 0);
        await compareExport(await downloadText(), 'offline settled chord ' + state);
      }
      el('release').click();
      el('animate').click();
    }
    const frames = [];
    const captureNotes = full ? [21, 22, 59, 60, 70, 71, 72, 73, 106, 107, 108] : animatedNotes;
    async function save(label, frame) {
      const selectedDepths = depths(captureNotes, frame);
      await compareNotes(selectedDepths, label);
      frames.push({ label, selectedDepths, pixels: surface.getImageData(0, 0, canvas.width, canvas.height) });
    }
    await save('rest', 0);
    for (const note of captureNotes) el(buttonFor(note)).click();
    step(press / 2);
    await save('half press', 10);
    el('annotate').click();
    await compareNotes(depths(captureNotes, 10), 'showing annotations preserves the half-pressed chord');
    el('annotate').click();
    await compareNotes(depths(captureNotes, 10), 'hiding annotations preserves the half-pressed chord');
    compareHits('half press');
    const exportSvg = new DOMParser().parseFromString(await downloadText(), 'image/svg+xml').documentElement;
    await compareNotes(depths(captureNotes, 10), 'export preserves the displayed mid-press frame');
    step(press / 2 + 1);
    await save('held', 20);
    await compareExport(new XMLSerializer().serializeToString(exportSvg), 'offline SVG composite after matching Canvas sampling');
    exportSvg.setAttribute('width', ref.width);
    exportSvg.setAttribute('height', ref.height);
    exportSvg.setAttribute('preserveAspectRatio', 'none');
    const fittedSvg = difference(await raster(new XMLSerializer().serializeToString(exportSvg)), ref);
    await fit(wide || full ? 757.5 : bothBlack ? 284.25 : partial ? 254.25 : 487.25);
    await compareNotes(depths(captureNotes, 20), 'held chord after refit');
    compareHits('refitted held chord');
    await fit(cssWidth);
    await compareNotes(depths(captureNotes, 20), 'held chord after returning to original fit');
    el('release').click();
    step(55);
    await save('mid-release', 5);
    compareHits('mid-release');
    step(56);
    await save('released', 0);
    compareHits('released');
    bare.destroy();
    bareHost.remove();
    el('annotate').click();
    const labels = actual.querySelector('[data-layer="labels"]');
    const markers = [...actual.querySelectorAll('[data-layer="overlays"] circle')];
    assert(labels?.querySelector('[data-decoration-note="64"]').textContent === 'E4'
      && labels.querySelector('[data-decoration-note="66"] text') && markers.length === 2, 'both note labels and overlays');
    const toScreen = (x, y) => new DOMPoint(x, y).matrixTransform(actual.getScreenCTM());
    actual.scrollIntoView({ block: 'center' });
    function clickKey(x, y, label, pressed) {
      const point = toScreen(x - origin + (full ? 4802 : 0), y);
      const target = document.elementFromPoint(point.x, point.y);
      assert(target && el('octave').contains(target), 'SVG hit surface over Canvas at ' + label);
      target.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: point.x, clientY: point.y }));
      assert(el(label).getAttribute('aria-pressed') === String(pressed), 'hit selects ' + label);
    }
    clickKey(520, 580, 'white', true);
    clickKey(827, 220, 'black', true);
    clickKey(520, 580, 'white', false);
    clickKey(827, 220, 'black', false);
    if (bothBlack) {
      clickKey(408, 230, 'leading-black', true);
      clickKey(408, 230, 'leading-black', false);
      clickKey(730, 580, 'next-white', true);
      clickKey(730, 580, 'next-white', false);
    }
    await compare(0, 0, 'reversed before a visible frame');
    if (bothBlack || !partial) {
      el('animate').click();
      for (const note of captureNotes) el(buttonFor(note)).click();
    }
    const decorated = new DOMParser().parseFromString(await downloadText(), 'image/svg+xml').documentElement;
    assert(decorated.querySelector('[data-layer="labels"]')
      && decorated.querySelectorAll('[data-layer="overlays"] circle').length === 2, 'offline annotations exported');
    const annotatedRaster = await raster(new XMLSerializer().serializeToString(decorated));
    window.ivoryOfflineSvg = new XMLSerializer().serializeToString(decorated);
    if (bothBlack || !partial) {
      assert(decorated.querySelectorAll('[data-pressed-indicator][display="inline"]').length === captureNotes.length,
        'annotated export holds the chord');
      assert(decorated.querySelector('[data-ivory-texture]').getAttribute('href')
        === exportSvg.querySelector('[data-ivory-texture]').getAttribute('href'), 'annotated export uses the verified settled chord');
      el('release').click();
      el('animate').click();
    }
    const overlayColors = [[204, 36, 68], [35, 198, 236]];
    function hasColor(ctx, x, y, rgb) {
      const sample = ctx.getImageData(x, y, 1, 1).data;
      return rgb.every((channel, index) => Math.abs(channel - sample[index]) <= 2);
    }
    const overlayAnchors = markers.map((marker, index) => {
      const x = Number(marker.getAttribute('cx'));
      const y = Number(marker.getAttribute('cy'));
      assert(hasColor(annotatedRaster.getContext('2d'), x, y, overlayColors[index]), 'offline overlay color');
      return [x, y];
    });
    el('annotate').click();
    const cover = { position: 'fixed', top: '0', left: '0', zIndex: '10' };
    Object.assign(canvas.style, cover, { width: cssWidth + 'px', height: 'auto' });
    Object.assign(reference.style, cover);
    const svgHost = el('octave');
    Object.assign(svgHost.style, cover, { width: cssWidth + 'px' });
    svgHost.setAttribute('data-direct-svg', '');
    // Add the exported image for the direct-SVG screenshot control only.
    actual.insertBefore(document.importNode(exportSvg.querySelector('[data-ivory-texture]')),
      actual.querySelector('[data-pressed-indicator]'));
    window.showIvoryFrame = async (mode, index) => {
      const { label, selectedDepths, pixels } = frames[index];
      surface.putImageData(pixels, 0, 0);
      await setDepths(selectedDepths);
      canvas.style.visibility = mode === 'canvas' ? 'visible' : 'hidden';
      reference.style.visibility = mode === 'reference' ? 'visible' : 'hidden';
      svgHost.style.visibility = mode === 'svg' ? 'visible' : 'hidden';
      await afterPaint();
      return { label, dpr, width: ref.width, height: ref.height };
    };
    window.showIvoryAnnotations = async (show, index) => {
      if (el('annotate').checked !== show) el('annotate').click();
      await window.showIvoryFrame('canvas', index);
      svgHost.removeAttribute('data-direct-svg');
      svgHost.style.visibility = 'visible';
      await afterPaint();
      return {
        labels: show ? [...actual.querySelectorAll('[data-layer="labels"] [data-decoration-note="64"] text, [data-layer="labels"] [data-decoration-note="66"] text')]
          .map(node => {
            const { x, y, width, height } = node.getBoundingClientRect();
            return { x, y, width, height };
          }) : [],
        markers: overlayAnchors.map(([x, y], index) => {
          const point = toScreen(x, y);
          return { x: point.x, y: point.y, color: overlayColors[index] };
        }),
      };
    };
    await window.showIvoryFrame('canvas', 0);
    document.body.dataset.pass = `PASS ${2 * motionSamples.length * singleNotes.length} fitted backing frames, held resize, hit testing and offline annotated export ` + JSON.stringify({
      dpr, range: rangeLabel, width: ref.width, height: ref.height, states: frames.map(({ label }) => label), fittedSvg,
      hitSweeps, hitPointsPerSweep: hitPoints.length, logicalMismatches, pngEncodes: encodes,
    });
  } else {
    el('white').click();
    step(press / 2);
    await compare(10, 0, 'white half press');
    el('black').click();
    step(press / 2 + 0.01);
    await compare(20, 10, 'white full, black half press');
    step(press / 2);
    await compare(20, 20, 'both full');
    el('white').click();
    step(55);
    await compare(5, 20, 'white half release with black held');
    el('white').click();
    // The reversal crosses frame 12.5 at this midpoint. Sample just past it.
    step(press / 2 + 0.01);
    await compare(13, 20, 'white rapid reversal');
    step(press);
    await compare(20, 20, 'white settles after reversal');
    el('release').click();
    step(55);
    await compare(5, 5, 'both mid-release');
    step(56);
    await compare(0, 0, 'both return to rest');
    assert(actual.isConnected && !actual.querySelector('[data-ivory-texture]'), 'live travel retains the SVG shell without a PNG');
    el('animate').click();
    el('black').click();
    await compare(0, 20, 'motion disabled');
    el('animate').click();
    el('white').click();
    const svgText = await downloadText();
    const svg = new DOMParser().parseFromString(svgText, 'image/svg+xml').documentElement;
    const embedded = [...svg.querySelectorAll('[data-ivory-texture]')];
    assert(svg.localName === 'svg' && embedded.length === 1 && !svg.querySelector('script')
      && embedded.every(node => node.getAttribute('href').startsWith('data:image/png;base64,')), 'self-contained SVG');
    await reference.setKeyDepth('E4', 1);
    await reference.setKeyDepth('F#4', 1);
    same(await raster(svgText), ref, 'offline renderToSVG exported settled target during motion');
    document.body.dataset.pass = 'PASS 84 native frame rasters, chord and reversal timing, disabled motion, offline renderToSVG. '
      + JSON.stringify({ preparationMs, liveFrameCounts, svgBytes: svgText.length });
  }
}

try {
  await exerciseIvory();
} catch (error) {
  document.body.dataset.failure = error.stack + ' ' + error.message;
}
