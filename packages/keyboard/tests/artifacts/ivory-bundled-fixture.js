const assert = (condition, message) => { if (!condition) throw new Error(message); };

async function run() {
  const { Keyboard } = Pianorealm;
  const params = new URLSearchParams(location.search);
  const name = params.get('range');
  const dpr = Number(params.get('dpr'));
  const [from, to, nativeWidth, origin, cssWidth] = {
    full: [21, 108, 10868, -4802, 759.5], 'two-octaves': [60, 83, 2928, 0, 759.5],
    octave: [60, 71, 1464, 0, 599.5], 'black-ends': [63, 66, 844, 210, 349.5],
  }[name];
  const notes = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const chord = [from, 64, 66, ...(name === 'full' || name === 'two-octaves' ? [71, 72] : []), to];
  const held = [...new Set(chord)].sort((a, b) => a - b);
  const reference = document.querySelector('reference-piano');
  const referenceHost = reference.parentElement;
  const host = document.createElement('div');
  for (const layer of [host, referenceHost]) layer.style.cssText = 'position:fixed;top:0;left:0';
  referenceHost.style.width = `${Math.ceil(cssWidth)}px`;
  document.body.replaceChildren(host, referenceHost);
  await customElements.whenDefined('reference-piano');
  await reference.ready;
  await reference.setRange(from, to);
  reference.setColor(null);
  reference.setKeyWidth(cssWidth * 209 / nativeWidth);
  const ref = reference.shadowRoot.querySelector('canvas');
  const range = { from, to };
  const sizing = { mode: 'fixed', width: cssWidth, height: cssWidth * 750 / nativeWidth };
  const keyboard = new Keyboard({ container: host, range, sizing, skin: 'realistic', pressedMode: 'color' });
  keyboard.setPressedKeys(held);
  keyboard.setSkin('ivory');
  assert(keyboard.getNoteAtPoint(50, 10) === null, 'pending Ivory hits must be inactive');
  await keyboard.whenReady();
  const canvas = host.querySelector('canvas');
  const svg = host.querySelector('svg');
  assert(canvas && svg.getAttribute('viewBox') === `0 0 ${nativeWidth} 750`, 'mounted built-in Canvas and shared scene');
  assert(canvas.width === ref.width && canvas.height === ref.height && devicePixelRatio === dpr, 'matched backing sizes');
  assert(JSON.stringify(keyboard.getPressedKeys()) === JSON.stringify(held), 'held keys survive selection');

  const surface = canvas.getContext('2d');
  const refContext = ref.getContext('2d');
  const read = ctx => ctx.getImageData(0, 0, canvas.width, canvas.height);
  async function setDepth(depth) {
    const render = reference.render;
    reference.render = () => {};
    try {
      for (const note of held) await reference.setKeyDepth(note, depth);
    } finally {
      reference.render = render;
    }
    reference.render();
  }
  function compare(context, label) {
    const expected = read(refContext).data;
    const actual = read(context).data;
    assert(actual.every((value, index) => value === expected[index]), `${name} DPR ${dpr}: ${label} pixel mismatch`);
  }
  await setDepth(1);
  compare(surface, 'held across skin switch');

  const saved = [];
  function checkHits() {
    const bounds = canvas.getBoundingClientRect();
    const referenceBounds = ref.getBoundingClientRect();
    const points = notes.map(note => {
      const key = reference.getKey(note);
      return [origin + key.x + key.w / 2, key.kind === 'black' ? 230.25 : 540.25];
    });
    for (let x = 0; x < nativeWidth; x += 3) {
      for (const y of [0.25, 230.25, 465.25, 540.25, 749.25]) points.push([x + origin + 0.25, y]);
    }
    for (const [x, y] of points) {
      const scale = bounds.width / nativeWidth;
      const refScale = reference.cssWidth / nativeWidth;
      const expected = reference.hit({ clientX: referenceBounds.left + (x - origin) * refScale,
        clientY: referenceBounds.top + y * refScale })?.midi ?? null;
      assert(keyboard.getNoteAtPoint(bounds.left + (x - origin) * scale, bounds.top + y * scale) === expected,
        `${name} photographed hit at ${x}, ${y}`);
    }
    return points.length;
  }

  const realFrame = requestAnimationFrame.bind(window);
  const realCancel = cancelAnimationFrame.bind(window);
  const paint = () => new Promise(resolve => realFrame(() => realFrame(resolve)));
  let clock = performance.now();
  let frame = 0;
  const pending = new Map();
  performance.now = () => clock;
  window.requestAnimationFrame = callback => { pending.set(++frame, callback); return frame; };
  window.cancelAnimationFrame = id => pending.delete(id);
  function step(ms) {
    clock += ms;
    const callbacks = [...pending.values()];
    pending.clear();
    for (const callback of callbacks) callback(clock);
  }
  async function capture(label, depth) {
    await setDepth(depth);
    compare(surface, label);
    saved.push({ label, depth, pixels: read(surface) });
  }
  keyboard.clearPressedKeys();
  step(111);
  await capture('rest', 0);
  const hitCount = checkHits();
  host.style.transform = 'translate(55px, 40px) rotate(12deg) scale(0.8, 0.55)';
  for (const note of notes) {
    const key = reference.getKey(note);
    const point = new DOMPoint(key.x + key.w / 2, key.kind === 'black' ? 230.25 : 540.25)
      .matrixTransform(svg.getScreenCTM());
    assert(keyboard.getNoteAtPoint(point.x, point.y) === note, `transformed hit for MIDI ${note}`);
  }
  host.style.transform = 'scale(0)';
  assert(keyboard.getNoteAtPoint(0, 0) === null, 'singular host transform');
  host.style.removeProperty('transform');
  keyboard.setPressedKeys(held);
  const half = (150 - 115 * 80 / 127) / 2;
  step(half);
  await capture('half press', 0.5);
  const labels = { mode: 'note' };
  const overlays = { E4: [{ type: 'circle', color: '#e22177', depth: 0.6 }] };
  keyboard.setOptions({ labels, overlays });
  assert(host.querySelector('[data-layer="labels"] text') && host.querySelector('[data-layer="overlays"] circle'), 'SVG annotations');
  compare(surface, 'adding annotations during travel');
  keyboard.setOptions({ labels: undefined, overlays: undefined });
  step(half + 1);
  await capture('held', 1);
  const exporting = Keyboard.renderToSVGAsync({ skin: 'ivory', range, pressedKeys: held, pressedMode: 'color', labels, overlays });
  keyboard.clearPressedKeys();
  step(55);
  await capture('mid-release', 0.25);
  checkHits();
  step(56);
  await capture('released', 0);
  const xml = await exporting;
  const exported = new DOMParser().parseFromString(xml, 'image/svg+xml').documentElement;
  assert(exported.localName === 'svg' && !exported.querySelector('script')
    && exported.querySelector('[data-layer="labels"] text') && exported.querySelector('[data-layer="overlays"] circle'), 'standalone annotated SVG');
  async function raster(source) {
    const url = URL.createObjectURL(new Blob([source], { type: 'image/svg+xml' }));
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      assert(image.naturalWidth === nativeWidth && image.naturalHeight === 750, 'offline SVG opens at native size');
      const native = document.createElement('canvas');
      native.width = image.naturalWidth;
      native.height = image.naturalHeight;
      native.getContext('2d').drawImage(image, 0, 0);
      return native;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  try {
    const annotated = await raster(xml);
    annotated.width = 0;
    assert(exported.querySelector('[data-ivory-texture][href^="data:image/png;base64,"]'), 'embedded PNG');
    for (const layer of exported.querySelectorAll('[data-layer]')) layer.remove();
    const artwork = await raster(new XMLSerializer().serializeToString(exported));
    const scratch = document.createElement('canvas');
    scratch.width = canvas.width;
    scratch.height = canvas.height;
    const context = scratch.getContext('2d');
    context.drawImage(artwork, 0, 0, canvas.width, canvas.height);
    artwork.width = 0;
    await setDepth(1);
    compare(context, 'settled artwork embedded in the offline SVG');
    await setDepth(0);
    compare(surface, 'export preserves live release');
  } finally {
    window.requestAnimationFrame = realFrame;
    window.cancelAnimationFrame = realCancel;
    delete performance.now;
  }

  window.showIvoryFrame = async (mode, index) => {
    const { label, depth, pixels } = saved[index];
    if (mode === 'reference') await setDepth(depth);
    else surface.putImageData(pixels, 0, 0);
    host.style.visibility = mode === 'canvas' ? 'visible' : 'hidden';
    referenceHost.style.visibility = mode === 'reference' ? 'visible' : 'hidden';
    await paint();
    return { label, dpr, width: canvas.width, height: canvas.height };
  };
  document.body.dataset.pass = `PASS bundled Ivory ${name} DPR ${dpr}, ${hitCount} points per hit sweep and offline SVG`;
}

run().catch(error => { document.body.dataset.failure = String(error.stack || error); });
