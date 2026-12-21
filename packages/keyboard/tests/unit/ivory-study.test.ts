import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { PianoKeyboard } from '../../src/index.js';
import { loadIvoryArtwork } from '../../src/ivory/artwork.js';
import { ivoryHeight, ivoryWidth, withIvoryArtwork } from '../../src/scene/ivory-study.js';
import type { IvoryArtwork, IvoryPng } from '../../src/scene/ivory-study.js';

const png: IvoryPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAAAAAA6fptVAAAACklEQVR4nGNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==';
const whitePng: IvoryPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAAAAAA6fptVAAAACklEQVR4nGP4DwABAQEAsTj2FAAAAABJRU5ErkJggg==';

it('rejects a prepared Ivory canvas with incorrect dimensions', async () => {
  const { window } = new JSDOM();
  try {
    const canvas = window.document.createElement('canvas');
    await expect(loadIvoryArtwork(window.document, 'octave', () => canvas))
      .rejects.toThrow('Unexpected dimensions for octave.png.');
  } finally {
    window.close();
  }
});

it.each([
  { source: 'A4', other: 'G4', width: 206 },
  { source: 'B4', other: 'A4', width: 204 },
  { source: 'D', other: 'E', width: 212 },
  { source: 'E', other: 'F4', width: 210 },
  { source: 'F4', other: 'E', width: 210 },
  { source: 'As4', other: 'Gs4', width: 116, height: 466 },
  { source: 'Gs4', other: 'Fs4', width: 116, height: 466 },
])('skips the $source PNG atlas when key-sized SVG poses are supplied', async ({ source, other, width, height = 749 }) => {
  const { window } = new JSDOM();
  try {
    const requests: string[] = [];
    const read = (name: string) => {
      requests.push(name);
      return Promise.reject(new Error('Stop before decoding.'));
    };
    // The test stops at asset loading, before the compositor draws these poses.
    const poses = Array.from({ length: 21 }, () => ({ width, height, close() {} }));
    await expect(loadIvoryArtwork(window.document, 'octave', read, new Map([[source, poses]])))
      .rejects.toThrow('Stop before decoding.');
    expect(requests).toContain(`${source}-cavity.png`);
    expect(requests).toContain(`${other}-atlas.png`);
    expect(requests).not.toContain(`${source}-atlas.png`);
  } finally {
    window.close();
  }
});

describe('bundled Ivory SVG configuration', () => {
  it.each(['ivory', 'ivory-vector'] as const)('requires browser preparation for %s export', async skin => {
    expect(() => PianoKeyboard.renderToSVG({ skin })).toThrow(/renderToSVGAsync/);
    await expect(PianoKeyboard.renderToSVGAsync({ skin })).rejects.toThrow(/requires a browser/);
  });

  it('keeps the plain SVG skins synchronous', async () => {
    const vector = { skin: 'realistic', idPrefix: 'vector-svg' } as const;
    expect(await PianoKeyboard.renderToSVGAsync(vector)).toBe(PianoKeyboard.renderToSVG(vector));
  });

  it.each(['ivory', 'ivory-vector'] as const)('validates %s orientation, view, and range before loading', async skin => {
    await expect(PianoKeyboard.renderToSVGAsync({ skin, orientation: 'vertical' })).rejects.toThrow(/horizontal/);
    await expect(PianoKeyboard.renderToSVGAsync({ skin, view: 'front-perspective' })).rejects.toThrow(/Front perspective/);
    await expect(PianoKeyboard.renderToSVGAsync({ skin, range: { from: 'E4', to: 'F#4' } })).rejects.toThrow(/Ivory supports/);
  });
});

const artwork: IvoryArtwork = {
  presentFrame: () => { throw new Error('Static export must use a prepared endpoint'); },
  hitTest: () => { throw new Error('Static export must not query a mounted hit mask'); },
};
const options = {
  skin: 'realistic',
  range: { from: 60, to: 71 },
  sizing: { whiteKeyWidth: ivoryWidth / 7, whiteKeyHeight: ivoryHeight, blackKeyWidth: 116, blackKeyHeight: 466 },
  idPrefix: 'ivory-test',
} as const;

describe('the local Ivory SVG study', () => {
  it('serializes one prepared composite for the pressed notes without DOM globals', () => {
    expect(typeof document).toBe('undefined');
    const textured = withIvoryArtwork({ ...options, pressedKeys: [64, 72] },
      { ...artwork, snapshot: { png: whitePng, notes: [64] } });
    const svg = PianoKeyboard.renderToSVG(textured);
    expect(svg).toContain(`href="${whitePng}"`);
    expect(svg.match(/href="data:image\/png;base64,/g)).toHaveLength(1);
    expect(PianoKeyboard.renderToSVG(textured)).toBe(svg);
  });

  it('accepts a snapshot for the two octave endpoints', () => {
    const textured = withIvoryArtwork({ ...options, pressedKeys: [60, 71] },
      { ...artwork, snapshot: { png, notes: [60, 71] } });
    expect(PianoKeyboard.renderToSVG(textured)).toContain(`href="${png}"`);
  });

  it('places B4 and C5 on opposite sides of the two-octave join', () => {
    const textured = withIvoryArtwork({ ...options, range: { from: 60, to: 83 }, pressedKeys: [71, 72] },
      { ...artwork, range: 'two-octaves', snapshot: { png, notes: [71, 72] } });
    const svg = PianoKeyboard.renderToSVG(textured);
    expect(svg).toContain('viewBox="0 0 2928 750"');
    expect(svg).toContain('data-note="71" x="1260"');
    expect(svg).toContain('data-note="72" x="1464"');
    expect(svg.match(/data-note="/g)).toHaveLength(24);
  });

  it('includes both endpoints, the middle seam, and all 88 key nodes for the full range', () => {
    const textured = withIvoryArtwork({ ...options, range: { from: 21, to: 108 }, pressedKeys: [21, 71, 72, 108] },
      { ...artwork, range: 'full', snapshot: { png, notes: [21, 71, 72, 108] } });
    const svg = PianoKeyboard.renderToSVG(textured);
    expect(svg).toContain('viewBox="0 0 10868 750"');
    expect(svg).toContain('data-note="21" x="0"');
    expect(svg).toContain('data-note="71" x="6062"');
    expect(svg).toContain('data-note="72" x="6266"');
    expect(svg).toContain('data-note="108" x="10658"');
    expect(svg.match(/data-note="/g)).toHaveLength(88);
  });

  it('exports the full context width for a black-ended partial range with only three playable notes', () => {
    const textured = withIvoryArtwork({ ...options, range: { from: 64, to: 66 }, pressedKeys: [66] },
      { ...artwork, range: 'partial', snapshot: { png, notes: [66] } });
    const svg = PianoKeyboard.renderToSVG(textured);
    expect(svg).toContain('viewBox="0 0 632 750"');
    expect(svg).toContain('data-ivory-texture=""');
    expect(Array.from(svg.matchAll(/data-note="(\d+)"/g), match => match[1])).toEqual(['64', '65', '66']);
  });

  it('exports both black endpoints with white context excluded from the key nodes', () => {
    const textured = withIvoryArtwork({ ...options, range: { from: 63, to: 66 }, pressedKeys: [63, 64, 65, 66] },
      { ...artwork, range: 'black-ends', snapshot: { png: whitePng, notes: [63, 64, 65, 66] } });
    const svg = PianoKeyboard.renderToSVG(textured);
    expect(svg).toContain('viewBox="0 0 844 750"');
    expect(svg).toContain('data-note="63" x="159"');
    expect(svg).toContain('data-note="66" x="569"');
    expect(svg).toContain(`href="${whitePng}"`);
    expect(Array.from(svg.matchAll(/data-note="(\d+)"/g), match => match[1])).toEqual(['64', '65', '63', '66']);
  });

  it('rejects missing snapshots and snapshots of an earlier selection', () => {
    const requested = { ...options, pressedKeys: [64] };
    expect(() => PianoKeyboard.renderToSVG(withIvoryArtwork(requested, artwork))).toThrow(/snapshot of the selected notes/);
    expect(() => PianoKeyboard.renderToSVG(withIvoryArtwork(requested,
      { ...artwork, snapshot: { png, notes: [] } }))).toThrow(/snapshot of the selected notes/);
  });

  it('scopes artwork to explicitly associated matching options and rejects non-PNG sources', () => {
    expect(PianoKeyboard.renderToSVG(options)).not.toContain('data-ivory-texture');
    expect(PianoKeyboard.renderToSVG(withIvoryArtwork({ ...options, view: 'front-perspective' } as const, artwork)))
      .not.toContain('data-ivory-texture');
    const invalid = 'data:image/svg+xml;base64,PHN2Zy8+' as IvoryPng;
    expect(() => withIvoryArtwork(options, { snapshot: { png: invalid, notes: [] } })).toThrow(/embedded PNG/);
  });
});
