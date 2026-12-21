import { bundledIvoryUrl } from './asset-url.js';
import { loadIvoryArtwork } from './artwork.js';
import { loadVectorIvoryArtwork } from './vector-artwork.js';
import type { IvoryRange, IvorySkin } from '../scene/ivory-study.js';

export async function readBundledIvoryAsset(name: string): Promise<Blob> {
  const url = bundledIvoryUrl(name);
  if (!url) throw new Error(`Bundled Ivory asset is missing: ${name}`);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Unable to load bundled Ivory asset ${name} (${response.status})`);
  return response.blob();
}

export function loadBundledIvoryArtwork(document: Document, range: IvoryRange, skin: IvorySkin) {
  const load = skin === 'ivory-vector' ? loadVectorIvoryArtwork : loadIvoryArtwork;
  return load(document, range, readBundledIvoryAsset);
}
