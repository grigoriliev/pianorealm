import { ivoryAnimatedNotes, ivoryLastFrame } from '../scene/ivory-study.js';
import type { IvoryArtwork, IvoryPng, IvoryRange } from '../scene/ivory-study.js';

export async function captureIvorySnapshot(
  range: IvoryRange, selected: ReadonlySet<number>, composite: NonNullable<IvoryArtwork['live']>['composite'],
): Promise<NonNullable<IvoryArtwork['snapshot']>> {
  const animated = ivoryAnimatedNotes(range);
  const notes = animated.filter(note => selected.has(note));
  const canvas = composite(animated.map(note => selected.has(note) ? ivoryLastFrame : 0));
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(image => image ? resolve(image) : reject(new Error('Unable to encode the Ivory PNG.')), 'image/png');
  });
  const png = await new Promise<IvoryPng>((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(reader.result as IvoryPng), { once: true });
    reader.addEventListener('error', () => reject(reader.error), { once: true });
    reader.readAsDataURL(blob);
  });
  return { png, notes };
}
