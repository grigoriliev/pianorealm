// Native dimensions and tile bounds for the neutral Top-down Ivory artwork.
export const ivoryWidth = 1464;
export const ivoryHeight = 750;
export const ivoryLastFrame = 20;
export const ivoryRanges = {
  octave: { from: 60, to: 71, origin: 0, width: ivoryWidth },
  'two-octaves': { from: 60, to: 83, origin: 0, width: 2 * ivoryWidth },
  // A0 starts at the A template in C0's octave. C8 contributes just the final white tile.
  full: { from: 21, to: 108, origin: 1054 - 4 * ivoryWidth, width: 8 * ivoryWidth + 210 - 1054 },
  partial: { from: 64, to: 66, origin: 422, width: 632 },
  'black-ends': { from: 63, to: 66, origin: 210, width: 844 },
} as const;
export type IvoryRange = keyof typeof ivoryRanges;
export type IvorySkin = 'ivory' | 'ivory-vector';

export function isIvorySkin(skin: string): skin is IvorySkin {
  return skin === 'ivory' || skin === 'ivory-vector';
}

const bundledRanges = ['full', 'octave', 'two-octaves', 'black-ends'] as const satisfies readonly IvoryRange[];

export function bundledIvoryRange({ from, to }: { from: number; to: number }): IvoryRange {
  const range = bundledRanges.find(name => ivoryRanges[name].from === from && ivoryRanges[name].to === to);
  if (!range) throw new RangeError('Ivory supports A0–C8, C4–B4, C4–B5, and D♯4–F♯4');
  return range;
}

export const ivoryDimensions = Object.freeze({
  whiteKeyWidth: ivoryWidth / 7, whiteKeyHeight: ivoryHeight, blackKeyWidth: 116, blackKeyHeight: 466,
});
function repeatOctaves<Key extends { note: number; x: number }>(keys: readonly Key[]): readonly Key[] {
  return Array.from({ length: 9 }, (_, index) => index - 4).flatMap(octave =>
    keys.map(key => ({ ...key, note: key.note + 12 * octave, x: key.x + ivoryWidth * octave })));
}
// Manifest positions in painter order. The top view uses G♯'s cap for C♯ and D♯.
export const ivoryWhiteKeys = repeatOctaves([
  { note: 60, x: 0, width: 210, source: 'F4' },
  { note: 62, x: 210, width: 212, source: 'D' },
  { note: 64, x: 422, width: 210, source: 'E' },
  { note: 65, x: 632, width: 210, source: 'F4' },
  { note: 67, x: 842, width: 212, source: 'G4' },
  { note: 69, x: 1054, width: 206, source: 'A4' },
  { note: 71, x: 1260, width: 204, source: 'B4' },
].map(key => ({ ...key, y: 1, height: 749 })));
export const ivoryBlackKeys = repeatOctaves([
  { note: 61, x: 147, source: 'Gs4' },
  { note: 63, x: 369, source: 'Gs4' },
  { note: 66, x: 779, source: 'Fs4' },
  { note: 68, x: 1006, source: 'Gs4' },
  { note: 70, x: 1223, source: 'As4' },
].map(key => ({ ...key, y: 0, width: 116, height: 466 })));
export const ivoryKeyBounds = new Map([...ivoryWhiteKeys, ...ivoryBlackKeys].map(
  ({ note, x, y, width, height }) => [note, { x, y, width, height }],
));
const octaveNotes = Object.freeze(Array.from({ length: 12 }, (_, index) => ivoryRanges.octave.from + index));
const twoOctaveNotes = Object.freeze([...octaveNotes, ...octaveNotes.map(note => note + 12)]);
const fullNotes = Object.freeze(Array.from({ length: 88 }, (_, index) => ivoryRanges.full.from + index));
export const ivoryPatches = [
  { note: 64, x: 422, width: 210, height: ivoryHeight },
  { note: 66, x: 779, width: 116, height: 466 },
] as const;
export function ivoryAnimatedNotes(range: IvoryRange | undefined): readonly number[] {
  if (range === 'full') return fullNotes;
  if (range === 'two-octaves') return twoOctaveNotes;
  if (range === 'partial') return [64, 66];
  if (range === 'black-ends') return [64, 66, 63, 65];
  return octaveNotes;
}

export type IvoryPng = `data:image/png;base64,${string}`;
export interface IvoryArtwork {
  readonly range?: IvoryRange;
  /** A single native composite for the export's selected notes. */
  readonly snapshot?: Readonly<{ png: IvoryPng; notes: readonly number[] }>;
  readonly live?: Readonly<{
    composite: (frames: readonly number[]) => HTMLCanvasElement;
    noteAtPixel: (x: number, y: number) => number | null;
  }>;
  /** Presentation callbacks used by the local study, which supplies its own Canvas. */
  readonly presentFrame?: (frames: readonly number[]) => void;
  readonly hitTest?: (clientX: number, clientY: number) => number | null;
}

export interface IvoryScene {
  readonly width: number;
  readonly artwork: IvoryArtwork;
  readonly pressed: readonly boolean[];
}

// Associate assets with a single options object without adding a public asset or URL option.
const localArtwork = new WeakMap<object, IvoryArtwork>();

export function withIvoryArtwork<T extends object>(options: T, artwork: IvoryArtwork): T {
  const png = /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/;
  const snapshot = artwork.snapshot;
  if (snapshot && (typeof snapshot.png !== 'string' || !png.test(snapshot.png))) {
    throw new TypeError('The local Ivory export requires an embedded PNG.');
  }
  if (snapshot) {
    const animated = ivoryAnimatedNotes(artwork.range);
    if (!snapshot.notes.every(note => animated.includes(note))) {
      throw new TypeError('The local Ivory snapshot notes must belong to the animated range.');
    }
  }
  localArtwork.set(options, Object.freeze({
    ...artwork,
    ...(snapshot && { snapshot: Object.freeze({ png: snapshot.png, notes: Object.freeze([...snapshot.notes]) }) }),
  }));
  return options;
}

export function getIvoryArtwork(options: object): IvoryArtwork | undefined {
  return localArtwork.get(options);
}
