import { ivoryAnimatedNotes, ivoryBlackKeys as blackKeys, ivoryWhiteKeys as whiteKeys, ivoryHeight as height, ivoryLastFrame as lastFrame, ivoryPatches, ivoryRanges, ivoryWidth } from '../scene/ivory-study.js';
import type { IvoryRange } from '../scene/ivory-study.js';
import { decodeIvoryImage } from './decode-image.js';

// Top-down tile sizes and source coordinates come from Ivory's octave manifest.
const columns = 7;
const rows = 3;
type Key = typeof whiteKeys[number];
type Region = Readonly<{
  start: number;
  width: number;
  tiles: readonly Key[];
  moving: readonly Key[];
  wholeOctave: boolean;
}>;
type WhiteStrip = Readonly<{ key: Key; caps: readonly Key[]; region: Region }>;

const octaveStart = (key: Key) => Math.floor(key.x / ivoryWidth) * ivoryWidth;

function context(canvas: HTMLCanvasElement, w: number, h: number, options?: CanvasRenderingContext2DSettings): CanvasRenderingContext2D {
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', options);
  if (!ctx) throw new Error('Canvas is unavailable.');
  return ctx;
}

type IvoryAsset = Blob | HTMLCanvasElement;
type ReadIvoryAsset = (name: string) => IvoryAsset | Promise<IvoryAsset>;
export type IvoryPoseImage = ImageBitmap | HTMLImageElement;

async function loadImage(
  document: Document, readAsset: ReadIvoryAsset, name: string, w: number, h: number,
): Promise<HTMLImageElement | HTMLCanvasElement> {
  const asset = await readAsset(name);
  const image = 'getContext' in asset ? asset : await decodeIvoryImage(document, asset);
  const width = 'naturalWidth' in image ? image.naturalWidth : image.width;
  const height = 'naturalHeight' in image ? image.naturalHeight : image.height;
  if (width !== w || height !== h) throw new Error(`Unexpected dimensions for ${name}.`);
  return image;
}

function buildHitMap(
  document: Document, keys: readonly Key[], width: number, origin: number,
  drawMask: (ctx: CanvasRenderingContext2D, key: Key) => void,
) {
  const notes = new Uint8Array(width * height);
  const scratch = document.createElement('canvas');
  for (const key of keys) {
    const ctx = context(scratch, key.width, key.height, { willReadFrequently: true });
    drawMask(ctx, key);
    const pixels = ctx.getImageData(0, 0, key.width, key.height).data;
    for (let y = 0; y < key.height; y++) {
      for (let x = 0; x < key.width; x++) {
        // Later black caps win over white keys, only where Ivory's resting mask is opaque enough.
        if (pixels[(y * key.width + x) * 4 + 3] > 80) notes[(key.y + y) * width + key.x - origin + x] = key.note;
      }
    }
  }
  return (x: number, y: number): number | null => {
    if (x < 0 || x >= width || y < 0 || y >= height) return null;
    return notes[y * width + x] || null;
  };
}

export async function loadIvoryArtwork(
  document: Document, rangeName: IvoryRange, readAsset: ReadIvoryAsset,
  preparedPoses: ReadonlyMap<string, readonly IvoryPoseImage[]> = new Map(),
) {
  const { from, to, width, origin } = ivoryRanges[rangeName];
  const playable = (key: Key) => key.note >= from && key.note <= to;
  const visibleWhites = whiteKeys.filter(key => key.x >= origin && key.x < origin + width);
  const keys = [...visibleWhites, ...blackKeys].filter(playable);
  const frameIndices = new Map(ivoryAnimatedNotes(rangeName).map((note, index) => [note, index]));
  const frameAt = (frames: readonly number[], key: Key) => frames[frameIndices.get(key.note) ?? -1] ?? 0;
  const movingKeys = keys.filter(key => frameIndices.has(key.note));
  const visibleBlacks = blackKeys.filter(playable);
  const f = whiteKeys.find(key => key.note === 65)!;
  const b = whiteKeys.find(key => key.note === 71)!;
  const regions: readonly Region[] = rangeName === 'full'
    ? [...new Set(visibleWhites.map(octaveStart))].map(x => {
      const start = Math.max(x, origin);
      const end = Math.min(x + ivoryWidth, origin + width);
      return {
        start, width: end - start, wholeOctave: end - start === ivoryWidth,
        tiles: visibleWhites.filter(key => octaveStart(key) === x),
        moving: movingKeys.filter(key => octaveStart(key) === x),
      };
    })
    : [{ start: origin, width, tiles: visibleWhites, moving: movingKeys, wholeOctave: false }];
  // Ivory repairs an orphaned left notch with F's left half and a right notch with B's right half.
  const blackNotes = new Set(blackKeys.map(key => key.note));
  function parts(key: Key) {
    if (blackNotes.has(key.note)) return [{ source: key, sx: 0, sw: key.width, x: 0, w: key.width }];
    const left = key.note - 1 < from && blackNotes.has(key.note - 1) ? f : key;
    const right = key.note + 1 > to && blackNotes.has(key.note + 1) ? b : key;
    const half = Math.floor(key.width / 2);
    const rightStart = Math.floor(right.width / 2);
    if (left === key && right === key) return [{ source: key, sx: 0, sw: key.width, x: 0, w: key.width }];
    return [
      { source: left, sx: 0, sw: Math.floor(left.width / 2), x: 0, w: half },
      { source: right, sx: rightStart, sw: right.width - rightStart, x: half, w: key.width - half },
    ];
  }
  async function loadTiles(templates: readonly Key[], kind: 'atlas' | 'cavity') {
    const unique = [...new Map(templates.map(key => [key.source, key])).values()]
      .filter(key => kind !== 'atlas' || !preparedPoses.has(key.source));
    return new Map(await Promise.all(unique.map(async key => [key.source,
      await loadImage(document, readAsset, `${key.source}-${kind}.png`, key.width * (kind === 'atlas' ? columns : 1),
        key.height * (kind === 'atlas' ? rows : 1))] as const)));
  }
  const [base, atlases, cavities] = await Promise.all([
    loadImage(document, readAsset, 'octave.png', ivoryWidth, height),
    loadTiles(keys.flatMap(key => parts(key).map(({ source }) => source)), 'atlas'),
    loadTiles(movingKeys.flatMap(key => parts(key).map(({ source }) => source)), 'cavity'),
  ]);
  // A successful load takes ownership of the supplied poses until disposal.
  const atlasFrames = new Map(preparedPoses);
  if (rangeName === 'full' && typeof createImageBitmap === 'function') {
    for (const [name, atlas] of atlases) {
      const w = ('naturalWidth' in atlas ? atlas.naturalWidth : atlas.width) / columns;
      const h = ('naturalHeight' in atlas ? atlas.naturalHeight : atlas.height) / rows;
      const frames: ImageBitmap[] = [];
      try {
        for (let frame = 0; frame <= lastFrame; frame++) {
          frames.push(await createImageBitmap(atlas, frame % columns * w, Math.floor(frame / columns) * h, w, h));
        }
        atlasFrames.set(name, frames);
        atlases.delete(name);
      } catch {
        for (const frame of frames) frame.close();
      }
    }
  }
  function drawParts(
    ctx: CanvasRenderingContext2D, key: Key, kind: 'base' | 'atlas' | 'cavity',
    x: number, y: number, frame = 0, top = 0, rowCount = (kind === 'base' ? height : key.height) - top,
  ): void {
    for (const part of parts(key)) {
      const { source, sx, sw, x: offset, w } = part;
      const sprite = kind === 'atlas' ? atlasFrames.get(source.source)?.[frame] : undefined;
      const image = sprite ?? (kind === 'base' ? base : (kind === 'atlas' ? atlases : cavities).get(source.source)!);
      // World coordinates advance across octaves. The source artwork remains a single octave.
      const sourceX = kind === 'base' ? source.x - octaveStart(source)
        : kind === 'atlas' && !sprite ? frame % columns * source.width : 0;
      const sourceY = kind === 'atlas' && !sprite ? Math.floor(frame / columns) * source.height : 0;
      ctx.drawImage(image, sourceX + sx, sourceY + top, sw, rowCount, x + offset, y + top, w, rowCount);
    }
  }
  const noteAtPixel = buildHitMap(document, keys, width, origin, (ctx, key) => drawParts(ctx, key, 'atlas', 0, 0));
  // The contact gradients end above the bottom of the caps. The rest of the white can draw directly.
  const capEnd = Math.max(...visibleBlacks.map(key => key.y + key.height));
  const shadedHeight = rangeName === 'full' ? capEnd - f.y : f.height;
  const surface = context(document.createElement('canvas'), Math.max(...visibleWhites.map(key => key.width)), shadedHeight,
    { willReadFrequently: rangeName === 'full' });
  const octaveBackdrop = rangeName === 'full'
    ? context(document.createElement('canvas'), ivoryWidth, height, { alpha: false, willReadFrequently: true })
    : undefined;
  octaveBackdrop?.drawImage(base, 0, 0);
  const nearbyCaps = new Map(visibleWhites.map(key => [key, visibleBlacks.filter(cap =>
    cap.x <= key.x + key.width + 20 && cap.x + cap.width >= key.x - 20)]));
  const stripsByOctave = new Map(regions.filter(region => region.wholeOctave).map(region => [region,
    region.tiles.map(key => ({ key, caps: nearbyCaps.get(key)!, region }))]));
  const contactGradients = new Map<string, readonly [CanvasGradient, CanvasGradient]>();

  function drawWhite(
    ctx: CanvasRenderingContext2D, key: Key, x: number, frame: number, frames: readonly number[], topOnly = false,
  ): void {
    const caps = nearbyCaps.get(key)!;
    // Draw directly when no neighboring cap casts a shadow over this surface.
    if (!caps.some(cap => frame > frameAt(frames, cap))) {
      drawParts(ctx, key, 'atlas', x, key.y, frame, 0, topOnly ? shadedHeight : key.height);
      return;
    }
    surface.clearRect(0, 0, key.width, shadedHeight);
    drawParts(surface, key, 'atlas', 0, 0, frame);
    surface.save();
    surface.globalCompositeOperation = 'source-atop';
    for (const cap of caps) {
      const difference = frame - frameAt(frames, cap);
      if (difference <= 0) continue;
      const left = cap.x - key.x - 10;
      const right = cap.x + cap.width - key.x + 10;
      const edge = cap.y + 428 - key.y;
      const sideX = cap.x < key.x + key.width / 2 ? right : left;
      const signature = `${difference},${edge},${sideX}`;
      let gradients = contactGradients.get(signature);
      if (!gradients) {
        const depth = difference / lastFrame;
        const front = surface.createLinearGradient(0, edge - 3, 0, edge + 23);
        front.addColorStop(0, `rgba(25,17,8,${0.20 * depth})`);
        front.addColorStop(1, 'rgba(25,17,8,0)');
        const side = surface.createLinearGradient(sideX - 10, 0, sideX + 10, 0);
        side.addColorStop(0, 'rgba(20,15,10,0)');
        side.addColorStop(0.5, `rgba(20,15,10,${0.10 * depth})`);
        side.addColorStop(1, 'rgba(20,15,10,0)');
        gradients = [front, side];
        contactGradients.set(signature, gradients);
      }
      surface.fillStyle = gradients[0];
      surface.fillRect(left, edge - 3, right - left, 26);
      surface.fillStyle = gradients[1];
      surface.fillRect(sideX - 10, 0, 20, edge + 4);
    }
    surface.restore();
    ctx.drawImage(surface.canvas, 0, 0, key.width, shadedHeight, x, key.y, key.width, shadedHeight);
    if (!topOnly && shadedHeight < key.height) drawParts(ctx, key, 'atlas', x, key.y, frame, shadedHeight);
  }

  function drawBackdrop(ctx: CanvasRenderingContext2D, region: Region, offset: number): void {
    if (region.wholeOctave) {
      ctx.drawImage(octaveBackdrop!.canvas, region.start - offset, 0);
    } else {
      ctx.fillStyle = '#000';
      ctx.fillRect(region.start - offset, 0, region.width, height);
      for (const key of region.tiles) drawParts(ctx, key, 'base', key.x - offset, 0);
    }
  }

  let openOctave: HTMLCanvasElement | undefined;
  function octaveWithCavities(region: Region): HTMLCanvasElement {
    if (!openOctave) {
      const backdrop = context(document.createElement('canvas'), ivoryWidth, height,
        { alpha: false, willReadFrequently: true });
      drawBackdrop(backdrop, region, region.start);
      for (const key of region.moving) drawParts(backdrop, key, 'cavity', key.x - region.start, key.y);
      openOctave = backdrop.canvas;
    }
    return openOctave;
  }

  // Below the caps there are only single-white-key poses. Compose them once at native resolution.
  const bottomHeight = height - capEnd;
  const template = regions.find(region => region.wholeOctave);
  let lowerPoses: HTMLCanvasElement | undefined;
  if (template) {
    const poses = context(document.createElement('canvas'), ivoryWidth, bottomHeight * lastFrame,
      { alpha: false, willReadFrequently: true });
    const backdrop = octaveWithCavities(template);
    for (let frame = 1; frame <= lastFrame; frame++) {
      const y = (frame - 1) * bottomHeight;
      poses.drawImage(backdrop, 0, capEnd, ivoryWidth, bottomHeight, 0, y, ivoryWidth, bottomHeight);
      for (const key of template.tiles) {
        drawParts(poses, key, 'atlas', key.x - template.start, y - shadedHeight, frame, shadedHeight);
      }
    }
    lowerPoses = poses.canvas;
  }
  function draw(ctx: CanvasRenderingContext2D, frames: readonly number[], region: Region, offset: number): void {
    // Cavities depend on which keys moved, while the surfaces and contact shadows depend on depth.
    if (region.wholeOctave && region.moving.every(key => frameAt(frames, key))) {
      ctx.drawImage(octaveWithCavities(region), region.start - offset, 0);
    } else {
      drawBackdrop(ctx, region, offset);
      for (const key of region.moving) {
        if (frameAt(frames, key)) drawParts(ctx, key, 'cavity', key.x - offset, key.y);
      }
    }
    // Draw the moving white surfaces before the black caps.
    for (const key of region.moving) {
      const frame = frameAt(frames, key);
      if (!frame) continue;
      if (blackNotes.has(key.note)) {
        drawParts(ctx, key, 'atlas', key.x - offset, key.y, frame);
      } else {
        drawWhite(ctx, key, key.x - offset, frame, frames);
      }
    }
  }

  function drawCapSlice(ctx: CanvasRenderingContext2D, cap: Key, white: Key, x: number, frame: number): void {
    const from = Math.max(white.x, cap.x);
    const w = Math.min(white.x + white.width, cap.x + cap.width) - from;
    if (w <= 0) return;
    const sprite = frame ? atlasFrames.get(cap.source)?.[frame] : undefined;
    const src = sprite ?? (frame ? atlases : cavities).get(cap.source)!;
    const sourceX = (sprite ? 0 : frame % columns * cap.width) + from - cap.x;
    const sourceY = sprite ? 0 : Math.floor(frame / columns) * cap.height;
    ctx.drawImage(src, sourceX, sourceY,
      w, cap.height, x + from - white.x, cap.y, w, cap.height);
  }

  function drawStrip(ctx: CanvasRenderingContext2D, frames: readonly number[], strip: WhiteStrip, x: number): void {
    const { key, caps, region } = strip;
    const whiteFrame = frameAt(frames, key);
    const open = whiteFrame > 0 && caps.every(cap => frameAt(frames, cap) > 0);
    const backdrop = open ? octaveWithCavities(region) : octaveBackdrop!.canvas;
    ctx.drawImage(backdrop, key.x - region.start, 0, key.width, capEnd, x, 0, key.width, capEnd);
    if (!open) {
      if (whiteFrame) drawParts(ctx, key, 'cavity', x, key.y, 0, 0, shadedHeight);
      for (const cap of caps) if (frameAt(frames, cap)) drawCapSlice(ctx, cap, key, x, 0);
    }
    if (whiteFrame) drawWhite(ctx, key, x, whiteFrame, frames, true);
    for (const cap of caps) {
      const frame = frameAt(frames, cap);
      if (frame) drawCapSlice(ctx, cap, key, x, frame);
    }
  }

  function drawStripBottom(ctx: CanvasRenderingContext2D, frame: number, { key, region }: WhiteStrip, x: number): void {
    const backdrop = frame ? lowerPoses! : octaveBackdrop!.canvas;
    const y = frame ? (frame - 1) * bottomHeight : capEnd;
    ctx.drawImage(backdrop, key.x - region.start, y, key.width, bottomHeight, x, capEnd, key.width, bottomHeight);
  }

  const native = context(document.createElement('canvas'), width, height, { alpha: false, willReadFrequently: true });
  const patches = rangeName !== 'partial' ? undefined : ivoryPatches.map((patch, index) =>
    Array.from({ length: lastFrame + 1 }, (_, frame) => {
      draw(native, index === 0 ? [frame, 0] : [0, frame], regions[0], origin);
      return native.getImageData(patch.x - origin, 0, patch.width, patch.height);
    }));
  let previousFrames: readonly number[] | undefined;
  let sharedOctave: CanvasRenderingContext2D | undefined;
  let sharedStrip: CanvasRenderingContext2D | undefined;
  const composite = (frames: readonly number[]): HTMLCanvasElement => {
    if (patches) {
      for (const [index, patch] of ivoryPatches.entries()) {
        native.putImageData(patches[index][frames[index] ?? 0], patch.x - origin, 0);
      }
    } else {
      // The Top-down cap and its contact shadows stay within the same octave band.
      const previous = previousFrames;
      const octavesByDepth = new Map<string, Region[]>();
      const stripsByDepth = new Map<string, WhiteStrip[]>();
      for (const region of regions) {
        if (previous && region.moving.every(key => frameAt(frames, key) === frameAt(previous, key))) continue;
        if (!region.wholeOctave) {
          draw(native, frames, region, origin);
          continue;
        }
        const signature = region.moving.map(key => frameAt(frames, key)).join(',');
        const matching = octavesByDepth.get(signature);
        if (matching) matching.push(region);
        else octavesByDepth.set(signature, [region]);
      }
      for (const matching of octavesByDepth.values()) {
        const first = matching[0];
        if (matching.length === 1) {
          for (const strip of stripsByOctave.get(first)!) {
            const { key, caps } = strip;
            const frame = frameAt(frames, key);
            const whiteChanged = !previous || frame !== frameAt(previous, key);
            if (whiteChanged) drawStripBottom(native, frame, strip, key.x - origin);
            else if (previous && caps.every(cap => frameAt(frames, cap) === frameAt(previous, cap))) continue;
            const signature = [key.note % 12, frame, ...caps.map(cap => frameAt(frames, cap))].join(',');
            const copies = stripsByDepth.get(signature);
            if (copies) copies.push(strip);
            else stripsByDepth.set(signature, [strip]);
          }
        } else {
          // Each complete octave uses the same tiles and shadows for an identical depth pattern.
          sharedOctave ??= context(document.createElement('canvas'), ivoryWidth, height,
            { alpha: false, willReadFrequently: true });
          draw(sharedOctave, frames, first, first.start);
          for (const region of matching) native.drawImage(sharedOctave.canvas, region.start - origin, 0);
        }
      }
      // A white strip only depends on its own depth and the nearby black caps.
      for (const matching of stripsByDepth.values()) {
        const first = matching[0];
        if (matching.length === 1) {
          drawStrip(native, frames, first, first.key.x - origin);
        } else {
          sharedStrip ??= context(document.createElement('canvas'), surface.canvas.width, capEnd,
            { alpha: false, willReadFrequently: true });
          drawStrip(sharedStrip, frames, first, 0);
          for (const { key } of matching) {
            native.drawImage(sharedStrip.canvas, 0, 0, key.width, capEnd, key.x - origin, 0, key.width, capEnd);
          }
        }
      }
      previousFrames = frames.slice();
    }
    return native.canvas;
  };
  return {
    composite, noteAtPixel, width,
    dispose() {
      for (const frames of atlasFrames.values()) {
        for (const frame of frames) if ('close' in frame) frame.close();
      }
      atlasFrames.clear();
    },
  };
}
