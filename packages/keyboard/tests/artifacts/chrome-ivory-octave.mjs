import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const decodeSource = decodeSourceText();
const bundled = process.argv.includes('--bundled');
const skins = process.argv.includes('--skins');
const esmFixture = process.env.IVORY_ESM_FIXTURE;
const directory = await mkdtemp(join(tmpdir(), 'pianorealm-ivory-chrome-'));
let chrome;
try {
  if (!skins) {
    const build = spawnSync('python3', ['-B', fileURLToPath(new URL('./firefox-ivory-octave.py', import.meta.url)),
      '--build-fixture', directory, ...(bundled ? ['--bundled'] : [])], { stdio: 'inherit' });
    assert.equal(build.status, 0, 'build the shared local fixture');
  }
  chrome = spawn(process.env.CHROME_BIN || 'google-chrome', [
    '--headless', '--no-first-run', '--disable-background-networking', '--remote-debugging-pipe',
    '--force-prefers-reduced-motion=no-preference', `--user-data-dir=${directory}/profile`,
    ...(process.env.CHROME_TEST_NO_SANDBOX === '1' ? ['--no-sandbox'] : []),
  ], { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] });
  let errors = '';
  chrome.stderr.on('data', chunk => { errors = (errors + chunk).slice(-5000); });
  const pending = new Map();
  let next = 0;
  let input = '';
  chrome.stdio[4].setEncoding('utf8').on('data', chunk => {
    input += chunk;
    let end;
    while ((end = input.indexOf('\0')) >= 0) {
      const response = JSON.parse(input.slice(0, end));
      input = input.slice(end + 1);
      const callback = pending.get(response.id);
      if (!callback) continue;
      pending.delete(response.id);
      clearTimeout(callback.timeout);
      if (response.error) callback.reject(new Error(JSON.stringify(response.error)));
      else callback.resolve(response.result);
    }
  });
  chrome.on('exit', code => {
    for (const callback of pending.values()) {
      clearTimeout(callback.timeout);
      callback.reject(new Error(`Chrome exited (${code})\n${errors}`));
    }
    pending.clear();
  });
  function request(method, params = {}, sessionId) {
    return new Promise((resolve, reject) => {
      const id = ++next;
      const timeout = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`Timed out: ${method}\n${errors}`));
      }, 60000);
      pending.set(id, { resolve, reject, timeout });
      chrome.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
    });
  }

  console.log((await request('Browser.getVersion')).product);
  const { targetId } = await request('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await request('Target.attachToTarget', { targetId, flatten: true });
  const send = (method, params) => request(method, params, sessionId);
  async function evaluate(expression) {
    const { result, exceptionDetails } = await send('Runtime.evaluate', {
      expression, returnByValue: true, awaitPromise: true,
    });
    assert(!exceptionDetails, exceptionDetails?.exception?.description ?? result.description ?? exceptionDetails?.text);
    return result.value;
  }
  await send('Page.enable');
  await send('Network.enable');
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  if (skins) {
    const fixture = new URL('./ivory-skins.html', import.meta.url).href;
    await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: 2, mobile: false });
    for (const [edition, page] of [['standard', fixture], ['vector', fixture],
      ...(esmFixture ? [['esm', esmFixture]] : [])]) {
      if (edition === 'esm') {
        await send('Network.emulateNetworkConditions', {
          offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1,
        });
      }
      const { errorText } = await send('Page.navigate', { url: `${page}?edition=${edition}` });
      assert(!errorText, errorText);
      let summary;
      for (let i = 0; i < 250 && !summary; i++) {
        const [error, pass, online] = await evaluate(`location.search === '?edition=${edition}' && document.body
          ? [document.body.dataset.failure, document.body.dataset.pass, navigator.onLine] : []`);
        assert(!error, error);
        if (pass) {
          assert.equal(online, edition === 'esm');
          summary = pass;
        } else await delay(200);
      }
      assert(summary, `${edition} skin check timed out`);
      console.log(summary);
    }
  }
  const fixture = pathToFileURL(join(directory, 'fixture.html')).href;
  const benchmark = process.argv.includes('--benchmark');
  const ranges = [
    { name: 'full', width: 10868, origin: -4802, notes: 88 },
    { name: 'two-octaves', width: 2928, origin: 0, notes: 24 },
    { name: 'octave', width: 1464, origin: 0, notes: 12 },
    { name: 'partial', width: 632, origin: 422, notes: 3 },
    { name: 'black-ends', width: 844, origin: 210, notes: 4 },
  ];
  for (const [{ name, width: nativeWidth, origin, notes }, dpr] of (skins ? [] : ranges.flatMap(range => [[range, 1], [range, 2]]))) {
    if (benchmark && name !== 'full') continue;
    if (bundled && name === 'partial') continue;
    const query = `?dpr=${dpr}&range=${name}${benchmark ? '&benchmark=1' : ''}`;
    await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: dpr, mobile: false });
    const { errorText } = await send('Page.navigate', { url: `${fixture}${query}` });
    assert(!errorText, errorText);
    let summary;
    for (let i = 0; i < 250 && !summary; i++) {
      const state = await evaluate(`location.search === ${JSON.stringify(query)} && document.body
        ? [document.body.dataset.failure, document.body.dataset.pass, navigator.onLine] : []`);
      assert(!state[0], state[0]);
      if (state[1]) {
        assert.equal(state[2], false, 'Chrome is offline');
        summary = state[1];
      } else await delay(200);
    }
    assert(summary, `DPR ${dpr} fixture timed out`);
    console.log(summary);
    if (benchmark) continue;
    const shot = async () => (await send('Page.captureScreenshot', { format: 'png' })).data;
    for (let index = 0; index < 5; index++) {
      const sizing = await evaluate(`showIvoryFrame('reference', ${index})`);
      const reference = await shot();
      await evaluate(`showIvoryFrame('canvas', ${index})`);
      const canvas = await shot();
      const result = await compareShots(canvas, reference, sizing.width, sizing.height);
      assert.equal(result.pixels, 0, JSON.stringify({ ...sizing, ...result }));
      console.log(`PASS on-screen ${sizing.label} at DPR ${dpr}`);
    }
    if (bundled) continue;
    await evaluate('showIvoryAnnotations(false, 1)');
    const plain = await shot();
    const geometry = await evaluate('showIvoryAnnotations(true, 1)');
    const annotated = await shot();
    await evaluate(`(async () => {
      const [plain, annotated] = await Promise.all(${JSON.stringify([plain, annotated])}.map(decode));
      const { labels, markers } = ${JSON.stringify(geometry)};
      const dpr = devicePixelRatio;
      const fullRange = ${name === 'full'};
      if (labels.length !== 2 || (!fullRange && labels.some(({ x, y, width, height }) => {
        const left = Math.floor(x * dpr), top = Math.floor(y * dpr);
        const w = Math.ceil(width * dpr), h = Math.ceil(height * dpr);
        const before = plain.getImageData(left, top, w, h).data;
        const after = annotated.getImageData(left, top, w, h).data;
        return !before.some((value, index) => value !== after[index]);
      }))) throw new Error('Both labels must paint above the Canvas');
      for (const { x, y, color } of markers) {
        const pixel = annotated.getImageData(Math.floor(x * dpr), Math.floor(y * dpr), 1, 1).data;
        if (!color.every((value, index) => Math.abs(value - pixel[index]) <= 2)) {
          throw new Error('Expected overlay color, observed ' + Array.from(pixel));
        }
      }
      ${decodeSource}
    })()`);
    console.log(`PASS labels and on-screen overlay colors at DPR ${dpr}`);
    const hitTargets = [['white', 520, 580], ['black', 827, 220]];
    if (name !== 'partial') hitTargets.push(['leading-black', 408, 230], ['next-white', 730, 580]);
    if (name === 'full') {
      hitTargets.push(['note-21', -4777, 540], ['note-22', -4575, 230],
        ['note-71', 1434, 540], ['note-72', 1494, 540],
        ['note-107', 5843, 540], ['note-108', 6041, 540]);
    }
    if (name === 'octave' || name === 'two-octaves') {
      hitTargets.push(['note-60', 105, 580], ['note-61', 205, 220], ['note-62', 316, 580],
        ['note-67', 948, 580], ['note-68', 1064, 220], ['note-69', 1157, 580],
        ['note-70', 1281, 220], ['note-71', 1362, 580]);
    }
    if (name === 'two-octaves') {
      const firstOctaveIds = { white: 64, black: 66, 'leading-black': 63, 'next-white': 65 };
      const nextOctave = hitTargets.map(([id, pitch, depth]) => {
        const note = firstOctaveIds[id] ?? Number(id.slice(5));
        return [`note-${note + 12}`, pitch + 1464, depth];
      });
      hitTargets.push(...nextOctave);
    }
    for (const [button, pitch, depth] of hitTargets) {
      const { x, y } = await evaluate(`(() => {
        const point = new DOMPoint(${pitch - origin}, ${depth}).matrixTransform(document.querySelector('#octave svg').getScreenCTM());
        return { x: point.x, y: point.y };
      })()`);
      for (const pressed of [true, false]) {
        await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
        await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
        assert.equal(await evaluate(`document.getElementById('${button}').getAttribute('aria-pressed')`), String(pressed));
      }
    }
    console.log(`PASS actual Chrome mouse hits for ${hitTargets.length} animated notes at DPR ${dpr}`);
    if (name !== 'octave') {
      await evaluate(`(async () => {
        const picker = document.getElementById('ivory-range');
        const black = document.getElementById('black');
        const encodes = window.ivoryEncodingCount();
        black.click();
        for (const [range, width] of [['octave', 1464], [${JSON.stringify(name)}, ${nativeWidth}]]) {
          picker.value = range;
          picker.dispatchEvent(new Event('change'));
          for (let attempt = 0; picker.disabled && attempt < 100; attempt++) {
            await new Promise(resolve => setTimeout(resolve, 50));
          }
          const svg = document.querySelector('#octave svg');
          if (picker.disabled || svg.getAttribute('viewBox') !== '0 0 ' + width + ' 750'
              || svg.querySelectorAll('[data-pressed-indicator][display="inline"]').length !== 1
              || black.getAttribute('aria-pressed') !== 'true') {
            throw new Error('Held F♯4 did not survive switching to ' + range);
          }
        }
        if (window.ivoryEncodingCount() !== encodes) throw new Error('Range switches must not encode export images');
      })()`);
      console.log(`PASS held F♯4 through both range switches at DPR ${dpr}`);
    }
    const svgPath = join(directory, `offline-${nativeWidth}-${dpr}.svg`);
    await writeFile(svgPath, await evaluate('window.ivoryOfflineSvg'));
    const svgUrl = pathToFileURL(svgPath).href;
    const { errorText: exportError } = await send('Page.navigate', { url: svgUrl });
    assert(!exportError, exportError);
    let ready;
    for (let i = 0; i < 50 && !ready; i++) {
      ready = await evaluate(`location.href === ${JSON.stringify(svgUrl)} && document.readyState === 'complete'`);
      if (!ready) await delay(100);
    }
    assert(ready, 'standalone SVG navigated');
    const offline = await evaluate(`(async () => {
      const image = new Image();
      image.src = document.querySelector('[data-ivory-texture]').getAttribute('href');
      await image.decode();
      return [navigator.onLine, document.documentElement.localName, !!document.querySelector('[data-layer="labels"]'),
        document.querySelectorAll('[data-layer="overlays"] circle').length, !!document.querySelector('script'),
        image.naturalWidth, image.naturalHeight, document.querySelectorAll('[data-note]').length,
        document.querySelectorAll('[data-pressed-indicator][display="inline"]').length];
    })()`);
    const pressedCount = name === 'full' ? 11 : name === 'partial' ? 0 : notes;
    assert.deepEqual(offline, [false, 'svg', true, 2, false, nativeWidth, 750, notes, pressedCount],
      'standalone offline SVG file');
    console.log(`PASS standalone SVG file reopened offline at DPR ${dpr}`);
  }

  async function compareShots(actual, reference, width, height) {
    return evaluate(`(async () => {
      const [a, b] = await Promise.all(${JSON.stringify([actual, reference])}.map(decode));
      const x = a.getImageData(0, 0, ${width}, ${height}).data;
      const y = b.getImageData(0, 0, ${width}, ${height}).data;
      let pixels = 0, max = 0;
      for (let i = 0; i < x.length; i += 4) {
        const delta = Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i+1] - y[i+1]),
          Math.abs(x[i+2] - y[i+2]), Math.abs(x[i+3] - y[i+3]));
        if (delta) pixels++;
        max = Math.max(max, delta);
      }
      return { pixels, max };
      ${decodeSource}
    })()`);
  }
} finally {
  if (chrome && chrome.exitCode === null) {
    chrome.kill();
    await new Promise(resolve => chrome.once('exit', resolve));
  }
  await rm(directory, { recursive: true, force: true, maxRetries: 3 });
}

function decodeSourceText() {
  return `async function decode(data) {
    const image = new Image();
    image.src = 'data:image/png;base64,' + data;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    return ctx;
  }`;
}
