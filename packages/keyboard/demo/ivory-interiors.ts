import { loadIvoryArtwork } from '../src/ivory/artwork.js';
import { readBundledIvoryAsset } from '../src/ivory/bundled-assets.js';
import { mountIvoryDisplay } from '../src/ivory/display.js';
import { ivoryAnimatedNotes, ivoryHeight, ivoryRanges, ivoryWidth } from '../src/scene/ivory-study.js';
import { a4, as4, b4, d4, e4, f4, fs4, g4, gs4, svgPoses } from '../src/ivory/vector-keys.js';
import { loadVectorIvoryArtwork } from '../src/ivory/vector-artwork.js';

type Frame = typeof svgPoses[number]['frame'];
const study = new URLSearchParams(location.search).get('study');
const fullStudy = study === 'full';
const range = fullStudy ? 'full' : 'octave';
const nativeWidth = ivoryRanges[range].width;
const contactStudy = study === 'contact';
const deSeam = study === 'de-seam';
const gaSeam = study === 'ga-seam';
const abSeam = study === 'ab-seam';
const gsStudy = study === 'gs-contact';
const asStudy = study === 'as-contact';
const capStudy = gsStudy || asStudy;
const seamStudy = study === 'seam' || deSeam || gaSeam || abSeam;
const independent = contactStudy || seamStudy || capStudy;
const firstNote = asStudy ? as4.note : gsStudy ? gs4.note : abSeam ? a4.note : gaSeam ? g4.note : deSeam ? d4.note : seamStudy ? f4.note : fs4.note;
const secondNote = asStudy ? a4.note : gsStudy ? g4.note : abSeam ? b4.note : gaSeam ? a4.note : contactStudy ? g4.note : e4.note;
const firstLabel = asStudy ? 'A♯4' : gsStudy ? 'G♯4' : abSeam ? 'A4' : gaSeam ? 'G4' : deSeam ? 'D4' : seamStudy ? 'F4' : 'F♯4';
const secondLabel = asStudy ? 'A4 and B4' : gsStudy ? 'G4 and A4' : abSeam ? 'B4' : gaSeam ? 'A4' : contactStudy ? 'G4' : 'E4';
const vectorKeys = fullStudy || asStudy ? [g4, d4, e4, f4, a4, b4, fs4, gs4, as4]
  : gsStudy ? [g4, d4, e4, f4, a4, b4, fs4, gs4]
  : abSeam ? [g4, d4, e4, f4, a4, b4, fs4]
  : gaSeam ? [g4, d4, e4, f4, a4, fs4] : deSeam ? [g4, d4, e4, f4, fs4]
  : seamStudy ? [g4, e4, f4, fs4] : contactStudy ? [g4, fs4] : [e4, fs4];
const contactFrames: readonly (readonly [Frame, Frame])[] = [
  [0, 0], [0, 10], [10, 10], [10, 20], [20, 10], [20, 20],
];
const depthLabel = { 0: 'rest', 10: 'half', 20: 'full' } as const;

function surface(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable.');
  return ctx;
}

function copyOctave(source: HTMLCanvasElement): HTMLCanvasElement {
  const ctx = surface(ivoryWidth, ivoryHeight);
  ctx.drawImage(source, 0, 0);
  return ctx.canvas;
}

const notes = ivoryAnimatedNotes(range);

function octaveFrames(first: number, second: number): number[] {
  const depths = new Map<number, number>([[firstNote, first], [secondNote, second]]);
  if (capStudy) depths.set(asStudy ? b4.note : a4.note, second);
  if (contactStudy) depths.set(gs4.note, second); // Keep G♯4 level with G4.
  return notes.map(note => depths.get(note) ?? 0);
}

// Time in milliseconds, then the two selected notes at independent pose depths.
const sequence = [
  [0, 0, 0], [300, 0, 0], [1200, 0, 20], [2100, 20, 20], [2450, 20, 20],
  [3100, 8, 20], [3800, 8, 2], [4400, 0, 0], [4700, 0, 0],
] as const;

function mountPlayback(artworks: readonly Awaited<ReturnType<typeof loadIvoryArtwork>>[]): void {
  const section = document.querySelector<HTMLElement>('#playback')!;
  const slider = section.querySelector<HTMLInputElement>('#travel')!;
  const button = section.querySelector('button')!;
  const depths = section.querySelector('#depths')!;
  const duration = sequence[sequence.length - 1][0];
  slider.max = String(duration);
  section.hidden = false;
  const displays = Array.from(section.querySelectorAll('canvas'), (canvas, index) =>
    mountIvoryDisplay(canvas, artworks[index].composite, artworks[index].noteAtPixel, ivoryWidth));
  let animation: number | undefined;
  let previous: string | undefined;
  let time = 0;

  function seek(position: number): void {
    time = Math.min(position, duration);
    slider.value = String(Math.round(time));
    const end = sequence.findIndex(([at], i) => i > 0 && time <= at);
    const [startTime, startFirst, startSecond] = sequence[end - 1];
    const [endTime, endFirst, endSecond] = sequence[end];
    const t = (time - startTime) / (endTime - startTime);
    const first = Math.round(startFirst + (endFirst - startFirst) * t);
    const second = Math.round(startSecond + (endSecond - startSecond) * t);
    const label = `${firstLabel} ${first * 5}% · ${secondLabel} ${second * 5}%`;
    if (label === previous) return;
    previous = label;
    depths.textContent = label;
    slider.setAttribute('aria-valuetext', label);
    const frames = octaveFrames(first, second);
    for (const display of displays) display.presentFrame(frames);
  }

  function pause(): void {
    if (animation !== undefined) cancelAnimationFrame(animation);
    animation = undefined;
    button.textContent = 'Play';
  }

  button.addEventListener('click', () => {
    if (animation !== undefined) return pause();
    if (time === duration) seek(0);
    const start = performance.now() - time;
    const tick = (now: number) => {
      seek(now - start);
      if (time === duration) pause();
      else animation = requestAnimationFrame(tick);
    };
    button.textContent = 'Pause';
    animation = requestAnimationFrame(tick);
  });
  slider.addEventListener('input', () => {
    pause();
    seek(slider.valueAsNumber);
  });
  window.addEventListener('pagehide', pause);
  seek(0);
}

async function compare(): Promise<void> {
  const status = document.querySelector<HTMLElement>('#status')!;
  if (fullStudy) {
    document.querySelector('main')!.classList.add('full-study');
    document.title = 'Ivory A0–C8 comparison';
    document.querySelector('h1')!.textContent = document.title;
    document.querySelector('#summary')!.textContent =
      'Compare all 88 keys at the same depth. The right column uses all nine SVG motion templates.';
  } else if (contactStudy) {
    document.title = 'Ivory F♯4–G4 contact shadow study';
    document.querySelector('h1')!.textContent = document.title;
    document.querySelector('#summary')!.textContent =
      'Play or scrub the staggered press and release. G♯4 follows G4 so the comparison isolates the shadow from F♯4.';
  } else if (capStudy) {
    document.title = `Ivory ${firstLabel} contact study`;
    document.querySelector('h1')!.textContent = document.title;
    document.querySelector('#summary')!.textContent =
      `Play or scrub ${firstLabel} against ${secondLabel}. The two white keys move together.`;
  } else if (seamStudy) {
    document.title = abSeam ? 'Ivory A4–B4 seam study' : gaSeam ? 'Ivory G4–A4 seam study' : deSeam ? 'Ivory D4–E4 seam study' : 'Ivory E4–F4 seam study';
    document.querySelector('h1')!.textContent = document.title;
    document.querySelector('#summary')!.textContent =
      `Play or scrub ${firstLabel} and ${secondLabel} independently. Both keys use SVG pose bitmaps in the right column.`;
  }
  const studyLink = fullStudy ? '#full-study' : asStudy ? '#as-contact-study' : gsStudy ? '#gs-contact-study' : abSeam ? '#ab-seam-study' : gaSeam ? '#ga-seam-study' : deSeam ? '#de-seam-study'
    : contactStudy ? '#contact-study' : seamStudy ? '#seam-study' : '#edge-study';
  document.querySelector(studyLink)?.setAttribute('aria-current', 'page');
  try {
    const assets = new Map<string, Promise<Blob>>();
    const read = (name: string) => {
      let asset = assets.get(name);
      if (!asset) {
        asset = readBundledIvoryAsset(name);
        assets.set(name, asset);
      }
      return asset;
    };
    const [original, vector] = await Promise.all([
      loadIvoryArtwork(document, range, read),
      loadVectorIvoryArtwork(document, range, read, vectorKeys),
    ]);
    const comparisons = contactStudy
      ? contactFrames.map(([first, second]) => ({ first, second, label: `${firstLabel} ${depthLabel[first]} · ${secondLabel} ${depthLabel[second]}` }))
      : svgPoses.map(({ frame, label }) => ({ first: frame, second: frame, label }));
    const rows = comparisons.map(pose => {
      const frames = fullStudy ? notes.map(() => pose.second) : octaveFrames(pose.first, pose.second);
      const section = document.createElement('section');
      section.className = 'pose';
      section.dataset.frame = String(pose.second);
      section.dataset[asStudy ? 'as4Frame' : gsStudy ? 'gs4Frame' : abSeam ? 'a4Frame' : gaSeam ? 'g4Frame' : deSeam ? 'd4Frame' : seamStudy ? 'f4Frame' : 'fs4Frame'] = String(pose.first);
      const title = document.createElement('h2');
      title.textContent = pose.label;
      const pair = document.createElement('div');
      pair.className = 'pair';
      const canvases = [original, vector].map((artwork, column) => {
        // Full-range stills share the compositor's native surface on resize.
        const image = fullStudy ? undefined : copyOctave(artwork.composite(frames));
        const composite = image ? () => image : () => artwork.composite(frames);
        const canvas = document.createElement('canvas');
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', `${column === 0 ? 'Original PNG' : 'SVG faces and bevels'}, ${pose.label.toLowerCase()}`);
        pair.append(canvas);
        return { canvas, composite };
      });
      section.append(title, pair);
      return { section, canvases };
    });
    document.querySelector('#poses')!.append(...rows.map(({ section }) => section));
    document.querySelector<HTMLElement>('#comparison')!.hidden = false;
    if (independent) mountPlayback([original, vector]);
    if (independent || fullStudy) {
      window.addEventListener('pagehide', event => {
        if (!event.persisted) {
          original.dispose();
          vector.dispose();
        }
      });
    } else {
      original.dispose();
      vector.dispose();
    }
    status.hidden = true;
    for (const { canvases } of rows) {
      for (const { canvas, composite } of canvases) {
        mountIvoryDisplay(canvas, composite, () => null, nativeWidth).presentFrame([]);
      }
    }
  } catch (error) {
    status.hidden = false;
    status.textContent = error instanceof Error ? error.message : 'Unable to prepare the comparison.';
  }
}

void compare();
