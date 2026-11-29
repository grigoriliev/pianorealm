import { bundledIvoryUrl } from './asset-url.js';

export async function readBundledIvoryAsset(name: string): Promise<Blob> {
  const url = bundledIvoryUrl(name);
  if (!url) throw new Error(`Bundled Ivory asset is missing: ${name}`);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Unable to load bundled Ivory asset ${name} (${response.status})`);
  return response.blob();
}
