import { loadIvoryArtwork } from './artwork.js';
import type { IvoryPoseImage } from './artwork.js';
import { decodeIvoryImage } from './decode-image.js';
import { ivoryBlackKeys, ivoryHeight, ivoryKeyBounds, ivoryLastFrame, ivoryRanges, ivoryWhiteKeys, ivoryWidth } from '../scene/ivory-study.js';
import type { IvoryRange } from '../scene/ivory-study.js';
import { a4, as4, b4, d4, e4, f4, fs4, g4, gs4, svgKey, svgPoseAt } from './vector-keys.js';
import type { VectorKey } from './vector-keys.js';

const allKeys = [g4, d4, e4, f4, a4, b4, fs4, gs4, as4];

export async function loadVectorIvoryArtwork(
  document: Document, range: IvoryRange, read: (name: string) => Promise<Blob>, keys: readonly VectorKey[] = allKeys,
) {
  const poses = new Map<string, IvoryPoseImage[]>();
  const rest = document.createElement('canvas');
  rest.width = ivoryWidth;
  rest.height = ivoryHeight;
  const restContext = rest.getContext('2d');
  if (!restContext) throw new Error('Canvas is unavailable.');
  restContext.drawImage(await decodeIvoryImage(document, await read('octave.png')), 0, 0);
  try {
    for (const key of keys) {
      const bounds = ivoryKeyBounds.get(key.note)!;
      const { width, height } = bounds;
      const source = key.atlas.replace(/-atlas\.png$/, '');
      const staging = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(width, height) : undefined;
      const context = staging?.getContext('2d');
      const frames: IvoryPoseImage[] = [];
      poses.set(source, frames);
      for (let frame = 0; frame <= ivoryLastFrame; frame++) {
        const image = await decodeIvoryImage(document, new Blob([svgKey(key, svgPoseAt(frame))], { type: 'image/svg+xml' }));
        if (staging && context && typeof staging.transferToImageBitmap === 'function') {
          context.drawImage(image, 0, 0);
          frames.push(staging.transferToImageBitmap());
        } else {
          frames.push(image);
        }
        if (frame === 0) {
          const cavity = await decodeIvoryImage(document, await read(key.cavity));
          const { from, to } = ivoryRanges.octave;
          // Shared templates need the same resting replacement at each octave placement.
          const placements = [...ivoryWhiteKeys, ...ivoryBlackKeys].filter(tile => tile.source === source && tile.note >= from && tile.note <= to);
          for (const { x, y } of placements.length ? placements : [bounds]) {
            restContext.drawImage(cavity, x, y);
            restContext.drawImage(image, x, y);
          }
        }
      }
    }
    return await loadIvoryArtwork(document, range, name => name === 'octave.png' ? rest : read(name), poses);
  } catch (error) {
    for (const frames of poses.values()) {
      for (const frame of frames) if ('close' in frame) frame.close();
    }
    throw error;
  }
}
