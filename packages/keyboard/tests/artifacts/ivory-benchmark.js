// Runs before the parity fixture installs its deterministic clock.
async function benchmarkIvory(canvas) {
  const prototype = IvoryTest.PianoKeyboard.prototype;
  const oldHit = prototype.getNoteAtPoint;
  let keyboard;
  prototype.getNoteAtPoint = function (x, y) {
    keyboard = this;
    return oldHit.call(this, x, y);
  };
  try {
    const bounds = canvas.getBoundingClientRect();
    el('octave').querySelector('svg').dispatchEvent(new MouseEvent('click', {
      bubbles: true, clientX: bounds.left - 1, clientY: bounds.top,
    }));
  } finally {
    prototype.getNoteAtPoint = oldHit;
  }
  assert(keyboard, 'mount available for the benchmark');

  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  function stats(values) {
    const sorted = [...values].sort((a, b) => a - b);
    const valueAt = p => Number((sorted[Math.ceil(sorted.length * p) - 1] ?? 0).toFixed(2));
    return { p50: valueAt(0.5), p95: valueAt(0.95) };
  }
  const screen = canvas.getContext('2d');
  const realDraw = screen.drawImage;
  const realFrame = window.requestAnimationFrame.bind(window);
  const realSvg = IvoryTest.PianoKeyboard.renderToSVG;
  const realDataUrl = HTMLCanvasElement.prototype.toDataURL;
  const realBlob = HTMLCanvasElement.prototype.toBlob;
  let currentFrame;
  let animation;
  let download;

  screen.drawImage = function (...args) {
    const start = performance.now();
    const result = realDraw.apply(this, args);
    if (currentFrame) currentFrame.blit += performance.now() - start;
    if (currentFrame) currentFrame.painted = true;
    return result;
  };
  window.requestAnimationFrame = callback => realFrame(timestamp => {
    const start = performance.now();
    currentFrame = { painted: false, blit: 0 };
    try {
      callback(timestamp);
    } finally {
      if (animation && currentFrame.painted) {
        animation.push({ work: performance.now() - start, blit: currentFrame.blit, timestamp });
      }
      currentFrame = undefined;
    }
  });
  HTMLCanvasElement.prototype.toDataURL = function (...args) {
    const start = performance.now();
    const png = realDataUrl.apply(this, args);
    if (download) download.encode = download.encodeSubmit = performance.now() - start;
    return png;
  };
  HTMLCanvasElement.prototype.toBlob = function (callback, ...args) {
    const start = performance.now();
    const measurement = download;
    realBlob.call(this, blob => {
      if (measurement) measurement.encode = performance.now() - start;
      callback(blob);
    }, ...args);
    if (measurement) measurement.encodeSubmit = performance.now() - start;
  };
  IvoryTest.PianoKeyboard.renderToSVG = function (...args) {
    const start = performance.now();
    const svg = realSvg.apply(this, args);
    if (download) download.serialize = performance.now() - start;
    return svg;
  };

  const all = Array.from({ length: 88 }, (_, index) => 21 + index);
  const spread = [21, 22, 59, 60, 70, 71, 72, 73, 106, 107, 108];
  // Offset each octave's batch membership so dense staggered travel exercises different depth patterns.
  const batches = Array.from({ length: 4 }, (_, index) => all.filter(note => note % 7 % 4 === index));
  try {
    const result = { dpr: devicePixelRatio, backing: [canvas.width, canvas.height], animation: [], exports: [] };
    for (const [label, notes] of [['single', [64]], ['spread-11', spread], ['all-88', all], ['staggered-88', all]]) {
      const work = [];
      const blit = [];
      const gaps = [];
      const pressUpdates = [];
      const releaseUpdates = [];
      for (let repeat = 0; repeat < 7; repeat++) {
        for (const [selection, counts] of [[notes, pressUpdates], [[], releaseUpdates]]) {
          animation = [];
          if (label === 'staggered-88') {
            const pressed = new Set(keyboard.getPressedKeys());
            for (const [index, batch] of batches.entries()) {
              if (index) await pause(20);
              for (const note of batch) {
                if (selection.length) pressed.add(note);
                else pressed.delete(note);
              }
              keyboard.setPressedKeys([...pressed]);
            }
          } else {
            keyboard.setPressedKeys(selection);
          }
          await pause(165);
          const frames = animation;
          animation = undefined;
          if (!repeat) continue; // Warm both directions for each load.
          counts.push(frames.length);
          for (const [index, frame] of frames.entries()) {
            work.push(frame.work);
            blit.push(frame.blit);
            if (index) gaps.push(frame.timestamp - frames[index - 1].timestamp);
          }
        }
      }
      assert(work.length > 0, 'animation produced frames');
      result.animation.push({
        label, workMs: stats(work), blitMs: stats(blit), gapMs: stats(gaps),
        intervals: gaps.length, intervalsOver25Ms: gaps.filter(gap => gap > 25).length,
        pressUpdates: stats(pressUpdates), releaseUpdates: stats(releaseUpdates),
      });
    }

    keyboard.setOptions({ animation: { enabled: false } });
    for (const [label, notes] of [['spread-11', spread], ['all-88', all]]) {
      const samples = [];
      keyboard.setPressedKeys(notes);
      for (let repeat = 0; repeat < 6; repeat++) {
        const originalClick = HTMLAnchorElement.prototype.click;
        let resolveClick;
        const clicked = new Promise(resolve => { resolveClick = resolve; });
        HTMLAnchorElement.prototype.click = function () { resolveClick(this.href); };
        download = {};
        const start = performance.now();
        try {
          el('download').click();
          download.handler = performance.now() - start;
          const href = await Promise.race([clicked, pause(5000).then(() => null)]);
          assert(href, 'download completed');
          download.ready = performance.now() - start;
          download.bytes = (await (await fetch(href)).blob()).size;
          if (repeat) samples.push(download);
        } finally {
          HTMLAnchorElement.prototype.click = originalClick;
          download = undefined;
        }
      }
      result.exports.push({
        label, bytes: samples[0].bytes,
        ...Object.fromEntries(['handler', 'ready', 'encode', 'encodeSubmit', 'serialize']
          .map(field => [field + 'Ms', stats(samples.map(sample => sample[field]))])),
      });
    }
    return result;
  } finally {
    window.requestAnimationFrame = realFrame;
    screen.drawImage = realDraw;
    HTMLCanvasElement.prototype.toDataURL = realDataUrl;
    HTMLCanvasElement.prototype.toBlob = realBlob;
    IvoryTest.PianoKeyboard.renderToSVG = realSvg;
  }
}
