import { PianoKeyboard } from '../src/index.js';
import type { StaticKeyboardOptions } from '../src/index.js';

function element<T extends HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

const animate = element<HTMLInputElement>('animate-travel');
const shared = { skin: 'realistic', range: { from: 60, to: 71 }, sizing: { mode: 'fixed' } } as const;
const frontOptions = { ...shared, view: 'front-perspective' } satisfies StaticKeyboardOptions;
const frontHost = element('front-view');
const front = new PianoKeyboard({ ...frontOptions, container: frontHost });
const top = new PianoKeyboard({ ...shared, container: element('top-view') });

const selections = [
  { button: element('press-white'), notes: [64] },
  { button: element('press-black'), notes: [66] },
  { button: element('press-chord'), notes: [66, 67, 69] },
];
function select(notes: readonly number[]): void {
  front.setPressedKeys(notes);
  top.setPressedKeys(notes);
  const pressed = new Set(notes);
  for (const { button, notes: selection } of selections) {
    button.setAttribute('aria-pressed', String(selection.every(note => pressed.has(note))));
  }
}

function toggle(notes: readonly number[]): void {
  const pressed = new Set(front.getPressedKeys());
  const releasing = notes.every(note => pressed.has(note));
  for (const note of notes) {
    if (releasing) pressed.delete(note);
    else pressed.add(note);
  }
  select([...pressed]);
}

for (const { button, notes } of selections) button.addEventListener('click', () => toggle(notes));
frontHost.addEventListener('click', event => {
  const note = front.getNoteAtPoint(event.clientX, event.clientY);
  if (note !== null) toggle([note]);
});
element('release-all').addEventListener('click', () => select([]));
animate.addEventListener('change', () => {
  const animation = { enabled: animate.checked };
  front.setOptions({ animation });
  top.setOptions({ animation });
});

element('download-front').addEventListener('click', () => {
  const svg = PianoKeyboard.renderToSVG({ ...frontOptions, pressedKeys: front.getPressedKeys(), idPrefix: 'front-export' });
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'realistic-front-c4-b4.svg';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
});
