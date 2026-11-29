import { formatNote, PianoKeyboard } from '../src/index.js';
import type { KeyboardOptionsPatch } from '../src/index.js';
import { loadIvoryArtwork } from '../src/ivory/artwork.js';
import { mountIvoryDisplay } from '../src/ivory/display.js';
import { ivoryAnimatedNotes, ivoryHeight, ivoryLastFrame, ivoryRanges, ivoryWidth, withIvoryArtwork } from '../src/scene/ivory-study.js';
import type { IvoryPng, IvoryRange } from '../src/scene/ivory-study.js';

function element<T extends HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

const options = {
  skin: 'realistic', range: { from: 60, to: 71 },
  sizing: {
    mode: 'fixed', whiteKeyHeight: ivoryHeight, whiteKeyWidth: ivoryWidth / 7,
    blackKeyHeight: 466, blackKeyWidth: 116,
  },
  pressedMode: 'indicator', indicator: { opacity: 0 },
} as const;
const baseline = new PianoKeyboard({ ...options, container: element('baseline') });
const picker = element<HTMLInputElement>('artwork');
const rangePicker = element<HTMLSelectElement>('ivory-range');
const status = element('status');
const controls = element<HTMLFieldSetElement>('controls');
const animate = element<HTMLInputElement>('animate');
const annotate = element<HTMLInputElement>('annotate');
const octaveHost = element('octave');
const annotations = {
  labels: { mode: 'note' },
  overlays: {
    E4: [{ type: 'circle', depth: 0.69, size: 44, color: '#cc2444' }],
    'F#4': [{ type: 'circle', depth: 0.45, size: 36, color: '#23c6ec' }],
  },
} as const satisfies KeyboardOptionsPatch;
const buttonIds = new Map([[63, 'leading-black'], [64, 'white'], [65, 'next-white'], [66, 'black']]);
const keyControls = element('note-buttons');
const keys = ivoryAnimatedNotes('full').map(note => {
  const button = document.createElement('button');
  button.id = buttonIds.get(note) ?? `note-${note}`;
  button.type = 'button';
  button.hidden = note < ivoryRanges.octave.from || note > ivoryRanges.octave.to;
  button.textContent = formatNote(note).replace('#', '♯');
  button.setAttribute('aria-pressed', 'false');
  keyControls.appendChild(button);
  return { note, button };
});
let octave: PianoKeyboard | undefined;
let artwork: (Pick<Awaited<ReturnType<typeof loadIvoryArtwork>>, 'composite'> & { range: IvoryRange }) | undefined;
let display: ReturnType<typeof mountIvoryDisplay> | undefined;

function select(notes: readonly number[]): void {
  baseline.setPressedKeys(notes);
  for (const key of keys) key.button.setAttribute('aria-pressed', String(notes.includes(key.note)));
}

function toggle(note: number): void {
  if (!ivoryAnimatedNotes(artwork?.range).includes(note)) return;
  if (octave?.getPressedKeys().includes(note)) octave.releaseKey(note);
  else octave?.pressKey(note);
}
for (const { note, button } of keys) button.addEventListener('click', () => toggle(note));
octaveHost.addEventListener('click', event => {
  const note = octave?.getNoteAtPoint(event.clientX, event.clientY);
  if (note !== null && note !== undefined) toggle(note);
});
annotate.addEventListener('change', () => {
  octave?.setOptions(annotate.checked ? annotations : { labels: undefined, overlays: undefined });
});
element('release').addEventListener('click', () => octave?.setPressedKeys([]));
animate.addEventListener('change', () => {
  const animation = { enabled: animate.checked };
  octave?.setOptions({ animation });
  baseline.setOptions({ animation });
});

async function prepare(): Promise<void> {
  if (!picker.files?.length) return;
  picker.disabled = true;
  rangePicker.disabled = true;
  controls.disabled = true;
  status.textContent = 'Preparing Ivory frames…';
  try {
    const range = rangePicker.value as IvoryRange;
    const { from, to } = ivoryRanges[range];
    const notesRange = { from, to };
    const files = new Map(Array.from(picker.files, file => [file.name, file]));
    const { composite, noteAtPixel, width } = await loadIvoryArtwork(octaveHost.ownerDocument, range, name => {
      const file = files.get(name);
      if (!file) throw new Error(`Missing ${name}. Choose the Ivory piano_full folder.`);
      return file;
    });
    const notes = octave?.getPressedKeys() ?? [];
    octave?.destroy();
    display?.dispose();
    octave = undefined;
    artwork = undefined;
    display = mountIvoryDisplay(element('ivory-canvas'), composite, noteAtPixel, width);
    octave = new PianoKeyboard(withIvoryArtwork({
      ...options, range: notesRange, ...(annotate.checked && annotations), container: octaveHost,
      animation: { enabled: false },
    }, { range, presentFrame: display.presentFrame, hitTest: display.hitTest }));
    baseline.setOptions({ range: notesRange });
    octave.setPressedKeys(notes);
    octave.setOptions({ animation: { enabled: animate.checked } });
    octave.on('pressedKeysChanged', select);
    artwork = { composite, range };
    const animated = ivoryAnimatedNotes(range);
    for (const key of keys) key.button.hidden = !animated.includes(key.note);
    select(notes);
    element('texture').hidden = false;
    display.resize();
    status.textContent = 'Ivory artwork loaded.';
  } catch (error) {
    if (!octave) display?.dispose();
    rangePicker.value = artwork?.range ?? 'octave';
    status.textContent = error instanceof Error ? error.message : 'Unable to load Ivory artwork.';
    picker.value = '';
  } finally {
    picker.disabled = false;
    rangePicker.disabled = false;
    controls.disabled = !artwork;
  }
}
picker.addEventListener('change', prepare);
rangePicker.addEventListener('change', prepare);

function encodePng(canvas: HTMLCanvasElement): Promise<IvoryPng> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (!blob) {
        reject(new Error('Unable to encode the Ivory PNG.'));
        return;
      }
      const reader = new FileReader();
      reader.addEventListener('load', () => resolve(reader.result as IvoryPng), { once: true });
      reader.addEventListener('error', () => reject(reader.error), { once: true });
      reader.readAsDataURL(blob);
    }, 'image/png');
  });
}

element('download').addEventListener('click', async () => {
  if (!artwork || !octave) return;
  const { range, composite } = artwork;
  const { from, to } = ivoryRanges[range];
  const pressedKeys = octave.getPressedKeys();
  const animated = ivoryAnimatedNotes(range);
  const selected = new Set(pressedKeys);
  const snapshotNotes = animated.filter(note => selected.has(note));
  const frames = animated.map(note => selected.has(note) ? ivoryLastFrame : 0);
  const exportOptions = {
    ...options, range: { from, to }, ...(annotate.checked && annotations),
    pressedKeys, idPrefix: 'ivory-export',
  };
  try {
    // toBlob snapshots the native pixels before live motion can change the composite again.
    const png = await encodePng(composite(frames));
    const svg = PianoKeyboard.renderToSVG(withIvoryArtwork(exportOptions, { range, snapshot: { png, notes: snapshotNotes } }));
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const link = document.createElement('a');
    link.href = url;
    const names = { octave: 'c4-b4', 'two-octaves': 'c4-b5', full: 'a0-c8', 'black-ends': 'ds4-fs4', partial: 'e4-fs4' };
    link.download = `realistic-ivory-${names[range]}.svg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : 'Unable to download the Ivory SVG.';
  }
});
