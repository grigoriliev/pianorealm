import { ivoryAnimatedNotes, ivoryHeight } from '../scene/ivory-study.js';
import type { IvoryScene } from '../scene/ivory-study.js';
import type { SvgNode } from './node.js';

export function describeIvoryTexture(scene: IvoryScene): SvgNode {
  const { snapshot, range } = scene.artwork;
  if (!snapshot || ivoryAnimatedNotes(range).some((note, index) => snapshot.notes.includes(note) !== scene.pressed[index])) {
    throw new TypeError('The local Ivory export needs a snapshot of the selected notes.');
  }
  return {
    name: 'image',
    attributes: {
      'data-ivory-texture': '', 'pointer-events': 'none', 'aria-hidden': 'true',
      width: scene.width, height: ivoryHeight,
      href: snapshot.png,
    },
  };
}
