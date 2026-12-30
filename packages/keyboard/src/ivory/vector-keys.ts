import { ivoryKeyBounds } from '../scene/ivory-study.js';

export const svgPoses = [
  {
    frame: 0, label: 'Rest', whiteBack: 4, shoulder: 437, lip: 717, toe: 744, e4Toe: 744,
    blackBack: 4, rim: 353, rimLight: 349.5, capEnd: 430,
    white: ['#b5a596', '#c1b3a6', '#cec1b6', '#dacec5', '#e2d7ce', '#ece2d9', '#f2e9e0', '#f3eae0', '#f2e8de'],
    g4: ['#af9f8f', '#bbac9e', '#c7baae', '#d1c6bc', '#dad0c7', '#e6ddd4', '#f0e6dd', '#f3eae1', '#f5ede4'],
    black: ['#101113', '#151517', '#212226', '#26282c', '#2a2b2f', '#292a2e', '#313135', '#3e3e43', '#46474c'],
  },
  {
    frame: 10, label: 'Half travel', whiteBack: 5, shoulder: 443, lip: 725, toe: 748, e4Toe: 745,
    blackBack: 8, rim: 359, rimLight: 357.5, capEnd: 435,
    white: ['#b2a192', '#c0b2a4', '#ccc0b4', '#d9cec4', '#e1d7ce', '#ebe2d9', '#f2e9df', '#f2e9e0', '#f2e8de'],
    g4: ['#ac9c8c', '#b9aa9c', '#c6b8ac', '#d1c5bb', '#dad0c7', '#e6dcd4', '#efe6dd', '#f3eae1', '#f5ede4'],
    black: ['#101112', '#131415', '#1f2125', '#25272b', '#2a2b2f', '#292a2e', '#2f2f33', '#3b3c40', '#434449'],
  },
  {
    frame: 20, label: 'Full travel', whiteBack: 7, shoulder: 450, lip: 732, toe: 748, e4Toe: 744,
    blackBack: 11, rim: 365, rimLight: 362.5, capEnd: 437,
    white: ['#af9e8f', '#bfb0a3', '#ccbfb3', '#d9cec4', '#e1d6cd', '#ebe1d8', '#f2e9e0', '#f2e9e0', '#f2e9de'],
    g4: ['#a99889', '#b8a99b', '#c5b7ab', '#d0c4ba', '#dad0c7', '#e6dcd3', '#efe6dc', '#f3eae1', '#f5ede4'],
    black: ['#101112', '#111214', '#1e2024', '#25272b', '#2a2b2f', '#292a2e', '#2e2e32', '#393a3e', '#414246'],
  },
] as const;

type Pose = Readonly<{
  frame: number;
  whiteBack: number;
  shoulder: number;
  lip: number;
  toe: number;
  e4Toe: number;
  blackBack: number;
  rim: number;
  rimLight: number;
  capEnd: number;
  white: readonly string[];
  g4: readonly string[];
  black: readonly string[];
}>;

export function svgPoseAt(frame: number): Pose {
  const start = svgPoses[frame < 10 ? 0 : 1];
  const end = svgPoses[frame < 10 ? 1 : 2];
  if (frame === start.frame) return start;
  if (frame === end.frame) return end;
  const t = (frame - start.frame) / (end.frame - start.frame);
  const mix = (a: number, b: number) => a + (b - a) * t;
  const colors = (from: readonly string[], to: readonly string[]) => from.map((color, index) => {
    const channels = [1, 3, 5].map(offset =>
      Math.round(mix(parseInt(color.slice(offset, offset + 2), 16), parseInt(to[index].slice(offset, offset + 2), 16))));
    return `rgb(${channels.join(', ')})`;
  });
  return {
    frame,
    whiteBack: mix(start.whiteBack, end.whiteBack),
    shoulder: mix(start.shoulder, end.shoulder),
    lip: mix(start.lip, end.lip),
    toe: mix(start.toe, end.toe),
    e4Toe: mix(start.e4Toe, end.e4Toe),
    blackBack: mix(start.blackBack, end.blackBack),
    rim: mix(start.rim, end.rim),
    rimLight: mix(start.rimLight, end.rimLight),
    capEnd: mix(start.capEnd, end.capEnd),
    white: colors(start.white, end.white),
    g4: colors(start.g4, end.g4),
    black: colors(start.black, end.black),
  };
}
export const d4 = { note: 62, atlas: 'D-atlas.png', cavity: 'D-cavity.png' } as const;
export const e4 = { note: 64, atlas: 'E-atlas.png', cavity: 'E-cavity.png' } as const;
export const f4 = { note: 65, atlas: 'F4-atlas.png', cavity: 'F4-cavity.png' } as const;
export const fs4 = { note: 66, atlas: 'Fs4-atlas.png', cavity: 'Fs4-cavity.png' } as const;
export const g4 = { note: 67, atlas: 'G4-atlas.png', cavity: 'G4-cavity.png' } as const;
export const a4 = { note: 69, atlas: 'A4-atlas.png', cavity: 'A4-cavity.png' } as const;
export const b4 = { note: 71, atlas: 'B4-atlas.png', cavity: 'B4-cavity.png' } as const;
export const gs4 = { note: 68, atlas: 'Gs4-atlas.png', cavity: 'Gs4-cavity.png' } as const;
export const as4 = { note: 70, atlas: 'As4-atlas.png', cavity: 'As4-cavity.png' } as const;
export type VectorKey = typeof d4 | typeof e4 | typeof f4 | typeof fs4 | typeof g4 | typeof a4 | typeof b4 | typeof gs4 | typeof as4;

function gradient(id: string, axis: 'x' | 'y', stops: readonly (readonly [number, string])[]): string {
  const start = stops[0][0];
  const end = stops[stops.length - 1][0];
  return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" color-interpolation="sRGB"
    x1="${axis === 'x' ? start : 0}" x2="${axis === 'x' ? end : 0}"
    y1="${axis === 'y' ? start : 0}" y2="${axis === 'y' ? end : 0}">
    ${stops.map(([position, color]) =>
      `<stop offset="${(position - start) / (end - start)}" stop-color="${color}"/>`).join('')}
  </linearGradient>`;
}

function e4Paths(back: number, shoulder: number, lip: number, toe: number) {
  const silhouette = `M 64 ${back} H 174 C 194 ${back} 205 ${back + 11} 206 ${back + 43}
    L 206 ${lip - 16} C 206 ${lip - 7} 201 ${lip - 4} 200 ${lip + 5}
    C 197 ${toe - 10} 191 ${toe} 182 ${toe}
    H 23 C 8 ${toe} 5 ${toe - 12} 5 ${toe - 29} L 3 ${shoulder + 25}
    Q 3 ${shoulder} 19 ${shoulder} H 55 Q 68 ${shoulder} 68 ${shoulder - 14} L 64 ${back + 21} Z`;
  const rim = `M 65 ${back + 2} H 173 C 193 ${back + 2} 202 ${back + 11} 203 ${back + 42}
    L 203 ${lip - 29} Q 203 ${lip} 180 ${lip} H 28 Q 9 ${lip} 8 ${lip - 23}
    L 6 ${shoulder + 25} Q 6 ${shoulder + 2} 20 ${shoulder + 2}
    H 55 Q 71 ${shoulder + 2} 71 ${shoulder - 14} Z`;
  const face = `M 69 ${back + 4} H 171 C 190 ${back + 4} 198 ${back + 13} 198 ${back + 43}
    L 197 ${lip - 30} Q 197 ${lip - 6} 178 ${lip - 6} H 28 Q 14 ${lip - 6} 14 ${lip - 25}
    L 13 ${shoulder + 25} Q 13 ${shoulder + 8} 22 ${shoulder + 8} H 56
    Q 76 ${shoulder + 8} 76 ${shoulder - 15} Z`;
  return { silhouette, rim, face };
}

function e4Bevel(back: number, shoulder: number, lip: number, toe: number): string {
  // The photographed lip turns upward at the right corner. Its highlight and
  // the darker front wall meet on the same curve as the key travels.
  const frontEdge = `M 12 ${lip - 15} Q 15 ${lip - 5} 32 ${lip - 4} H 176
    C 187 ${lip - 4} 194 ${lip - 8} 198 ${lip - 17} Q 201 ${lip - 23} 202 ${lip - 31}`;
  const frontWall = `${frontEdge} L 210 ${lip - 29} V ${toe} H 5 Z`;
  const rightBevel = `M 195 ${back + 32} Q 204 ${back + 38} 207 ${back + 48}
    L 208 ${lip - 20} L 202 ${lip - 18} L 192 ${lip - 12}
    Q 195 ${lip - 26} 195 ${lip - 44} Z`;
  return `
    <defs>
      ${gradient('e4-right-wall', 'x', [[195, '#d4c2b1'], [200, '#dfcfc0'], [203, '#e8d8c8'],
        [204.5, '#ebdccb'], [205.5, '#b8a99d'], [207, '#665649']])}
      ${gradient('e4-right-crest', 'y', [[back + 29, '#b29d88'], [100, '#e2d6c9'], [220, '#eaddd0'],
        [shoulder, '#fbf4eb'], [lip - 34, '#fcf5ee'], [lip - 20, '#f2e7db']])}
      ${gradient('e4-front-wall', 'y', [[lip - 30, '#eee3d7'], [lip - 12, '#d8c4af'],
        [lip - 5, '#cbb49f'], [lip, '#a78a72'], [lip + 5, '#ae9a83'], [toe, '#b29d84']])}
      ${gradient('e4-front-turn', 'x', [[150, '#b29a83'], [182, '#ab927a'], [192, '#947a63'],
        [198, '#806550'], [207, '#8a6e57']])}
      <clipPath id="e4-front"><path d="${frontWall}"/></clipPath>
    </defs>
    <g clip-path="url(#white-edge)">
      <path d="${rightBevel}" fill="url(#e4-right-wall)"/>
      <path d="M 198 ${back + 37} Q 201 ${back + 41} 201 ${back + 51}
        L 201 ${lip - 39} Q 200.5 ${lip - 28} 197 ${lip - 22}
        L 195.5 ${lip - 26} Q 197.5 ${lip - 35} 197.5 ${lip - 43} Z" fill="url(#e4-right-crest)"/>
      <path d="${frontWall}" fill="url(#e4-front-wall)"/>
      <path d="M 155 ${lip + 4} Q 181 ${lip + 6} 194 ${lip - 1} L 209 ${lip - 13}
        V ${toe} H 155 Z" clip-path="url(#e4-front)" fill="url(#e4-front-turn)" opacity=".55"/>
      <path d="${frontEdge}" fill="none" stroke="#fffaf2" stroke-width="2.2" opacity=".82"/>
    </g>`;
}

function g4Paths(back: number, shoulder: number, lip: number, toe: number) {
  const silhouette = `M 67 ${back} H 163 L 159 ${shoulder - 13}
    Q 159 ${shoulder} 171 ${shoulder} H 193 Q 209 ${shoulder} 209 ${shoulder + 22}
    L 206 ${lip - 20} C 206 ${toe - 12} 199 ${toe} 187 ${toe}
    H 25 C 9 ${toe} 5 ${toe - 13} 5 ${toe - 27} L 3 ${shoulder + 22}
    Q 3 ${shoulder} 19 ${shoulder} H 49 Q 63 ${shoulder} 63 ${shoulder - 13} Z`;
  const rim = `M 69 ${back + 2} H 161 L 156 ${shoulder - 14}
    Q 156 ${shoulder + 3} 172 ${shoulder + 3} H 192 Q 206 ${shoulder + 3} 206 ${shoulder + 22}
    L 203 ${lip - 24} Q 203 ${lip} 185 ${lip} H 27 Q 9 ${lip} 8 ${lip - 24}
    L 6 ${shoulder + 22} Q 6 ${shoulder + 3} 20 ${shoulder + 3}
    H 49 Q 66 ${shoulder + 3} 66 ${shoulder - 14} Z`;
  const face = `M 73 ${back + 4} H 157 L 152 ${shoulder - 12}
    Q 152 ${shoulder + 9} 172 ${shoulder + 9} H 191 Q 200 ${shoulder + 9} 200 ${shoulder + 24}
    L 198 ${lip - 25} Q 198 ${lip - 6} 182 ${lip - 6} H 29 Q 14 ${lip - 6} 14 ${lip - 25}
    L 13 ${shoulder + 24} Q 13 ${shoulder + 9} 21 ${shoulder + 9}
    H 49 Q 72 ${shoulder + 9} 72 ${shoulder - 13} Z`;
  return { silhouette, rim, face };
}

// Blend the vertical bevels into the existing shoulder and front lip.
function seamBevel(shoulder: number, lip: number, side: 'f-right' | 'g-left'): string {
  const isF = side === 'f-right';
  const start = shoulder + (isF ? 40 : 16);
  const end = lip - 18;
  const x = isF ? 193 : 5;
  const width = isF ? 12 : 9;
  return bevelStrip('seam', x, width, start, end, 'x', isF
    ? [[193, '#f2e9df00'], [196, '#fcf8f2'], [198, '#fffdf8'],
      [200, '#e8dcd0'], [202, '#bda694'], [204, '#dac1aa'], [207, '#ac8c73']]
    : [[5.5, '#fffdf5'], [7.5, '#e7dfd6'], [9.5, '#fffffc'], [11, '#fffdfa'], [14, '#f3eae100']]);
}

function bevelStrip(id: string, x: number, width: number, start: number, end: number,
  axis: 'x' | 'y', stops: readonly (readonly [number, string])[], outline?: string): string {
  const bounds = `x="${x}" y="${start}" width="${width}" height="${end - start}"`;
  const shape = outline ? `path d="${outline}"` : `rect ${bounds}`;
  return `
    <defs>
      ${gradient(id, axis, stops)}
      ${gradient(id + '-fade', 'y', [[start, '#ffffff00'], [start + 15, '#ffffff'],
        [end - 12, '#ffffff'], [end, '#ffffff00']])}
      <mask id="${id}-mask" mask-type="alpha" maskUnits="userSpaceOnUse" ${bounds}>
        <rect ${bounds} fill="url(#${id}-fade)"/>
      </mask>
    </defs>
    <${shape} fill="url(#${id})" mask="url(#${id}-mask)"/>`;
}

// The reflection below G♯ wraps around the shoulder into G's right bevel.
function g4Shoulder(shoulder: number, frame: number): string {
  const reflection = shoulder + (frame <= 10 ? frame * 0.06 : 0.6 - (frame - 10) * 0.03);
  return `
    <defs>
      ${gradient('g-shoulder', 'x', [[164, '#efe6dc00'], [171, '#eee5dc'], [198, '#eee5dc'],
        [200.5, '#fffcf7'], [202, '#f1e7df'], [204.5, '#ae9989'], [207, '#bda493'], [208, '#aa9584']])}
      ${gradient('g-shoulder-light', 'y', [[reflection, '#251e19'], [reflection + 1.5, '#bbb3aa'],
        [reflection + 3, '#fcfaf6'], [reflection + 4, '#ffffff'], [reflection + 6, '#eee5dc']])}
    </defs>
    <path d="M 164 ${shoulder + 3} H 194 Q 208 ${shoulder + 3} 208 ${shoulder + 21}
      V ${shoulder + 29} H 198 Q 198 ${shoulder + 9} 190 ${shoulder + 9} H 164 Z"
      fill="url(#g-shoulder)"/>
    <path d="M 164 ${Math.ceil(shoulder)} H 193 V ${shoulder + 1} Q 202 ${shoulder + 1} 202 ${shoulder + 8}
      H 199 Q 197 ${shoulder + 6} 191 ${shoulder + 6} H 164 Z" fill="url(#g-shoulder-light)"/>`;
}

// G reflects a warm stripe outside the crest. A's outer edge brightens toward the lip.
function g4RightBevel(shoulder: number, lip: number): string {
  const start = shoulder + 22;
  const end = lip - 26;
  // Follow the sloping wall inside its opaque pixels to preserve the hit outline.
  const strip = `M 194 ${start} H 208 L 206 ${shoulder + 172} V ${end} H 194 Z`;
  return bevelStrip('g-side', 194, 14, start, end, 'x', [
    [194, '#f3eae100'], [198, '#f6f0e9'], [200.5, '#fffefa'], [201.5, '#f5ede5'],
    [203.5, '#cbb8a7'], [204.5, '#c7b29f'], [206.5, '#e4cebc'], [207.5, '#cbb9aa'],
  ], strip);
}

function a4LeftBevel(shoulder: number, lip: number): string {
  const start = shoulder + 22;
  const end = lip - 26;
  return bevelStrip('a-outer', 5, 1, start, end, 'y', [
    [start, '#90867c'], [530, '#b7aca2'], [635, '#fff3e7'], [end, '#fffbed'],
  ]) + bevelStrip('a-inner', 6, 8, start, end, 'x', [
    [6, '#f6efe5'], [7.5, '#fffaf3'], [9, '#f1edea'], [11, '#fcfcfa'], [14, '#f3eae100'],
  ]);
}

// Carry the G bevel around the left turn, fading back into the straight lip.
function g4Corner(lip: number): string {
  const turn = `M 10 ${lip - 27} C 10 ${lip - 10} 15 ${lip - 5} 30 ${lip - 5} H 48`;
  return `
    <defs>
      ${gradient('g-turn', 'x', [[5.5, '#fff9ee'], [7.5, '#e1d4c7'], [11, '#f4e9dc'],
        [17, '#f6ede4'], [27, '#f4e9dd80'], [48, '#f4e9dd00']])}
      ${gradient('g-glint', 'x', [[10, '#fffefa'], [17, '#fffefa'], [43, '#fffefa00']])}
    </defs>
    <path d="M 5 ${lip - 30} V ${lip - 14} C 8 ${lip - 4} 16 ${lip} 29 ${lip}
      H 48 V ${lip - 7} H 29 Q 13 ${lip - 7} 13 ${lip - 25} Z" fill="url(#g-turn)"/>
    <path d="${turn}" fill="none" stroke="url(#g-glint)" stroke-width="3.5"/>`;
}

// The front wall stays light until the rim turns up beside A.
function g4RightCorner(edge: number, toe: number): string {
  const turn = `M 168 ${edge + 2} H 180 C 194 ${edge + 2} 204 ${edge - 7} 205 ${edge - 24}`;
  return `
    <defs>
      ${gradient('g-right-wall', 'x', [[168, '#b7a18b00'], [176, '#b7a18b'],
        [190, '#b49f89'], [195, '#a08a71'], [200, '#856e56'], [204, '#795f48']])}
      ${gradient('g-right-rim', 'x', [[168, '#f1e7de00'], [178, '#f1e7de'],
        [195, '#e5d7c9'], [200, '#ddcdbc'], [205, '#c1a68e']])}
      ${gradient('g-right-glint', 'x', [[170, '#fffefa00'], [181, '#fffefa'],
        [198, '#fffefa'], [201, '#fffefa00']])}
    </defs>
    <path d="${turn} Q 205 ${toe - 3} 186 ${toe - 3} H 168 Z" fill="url(#g-right-wall)"/>
    <path d="${turn} L 198 ${edge - 22} Q 196 ${edge - 6} 179 ${edge - 6} H 168 Z"
      fill="url(#g-right-rim)"/>
    <path d="M 170 ${edge - 5} H 178 Q 197 ${edge - 5} 200 ${edge - 24}"
      fill="none" stroke="url(#g-right-glint)" stroke-width="4"/>`;
}

// Keep the narrow reflected edge above a nearly even front wall as the lip descends.
function g4Lip({ lip, toe, frame }: Pose): string {
  const edge = lip - Math.max(0, frame - 10) / 10;
  const start = lip - 24;
  const end = toe - 1;
  const bounds = `x="29" y="${start}" width="153" height="${end - start}"`;
  return `
    <defs>
      ${gradient('g-lip', 'y', [[start, '#f5ede400'], [lip - 13, '#f3eae1'],
        [edge - 9, '#f3ebe2'], [edge - 6, '#faf6f0'], [edge - 4.5, '#fdfbf7'],
        [edge - 2, '#f1e7de'], [edge + 0.5, '#ebddcf'], [edge + 2, '#cdbba9'],
        [edge + 3.5, '#ae9a85'], [edge + 6, '#b7a18b'], [toe - 6, '#b7a28c'], [end, '#b7a28c00']])}
      ${gradient('g-lip-fade', 'x', [[29, '#ffffff00'], [43, '#ffffff'], [168, '#ffffff'], [182, '#ffffff00']])}
      <mask id="g-lip-mask" mask-type="alpha" maskUnits="userSpaceOnUse" ${bounds}>
        <rect ${bounds} fill="url(#g-lip-fade)"/>
      </mask>
    </defs>
    <rect ${bounds} fill="url(#g-lip)" mask="url(#g-lip-mask)"/>
    ${g4RightCorner(edge, toe)}`;
}

// The photographed G toe softens and recedes in the second half of travel.
// Fade the assembled layers together so the lip cannot extend past the wall.
function g4LowerEdge(frame: number, artwork: string): string {
  const travel = frame / 20;
  const midTravel = 1 - Math.abs(2 * travel - 1);
  return `
    <defs>
      ${gradient('g-edge', 'y', [[742.5 - travel, '#ffffff'],
        [744.5, `rgba(255,255,255,${0.4 + 0.3 * midTravel})`],
        [745.2 + 1.3 * midTravel, '#ffffff00']])}
      <mask id="g-edge-mask" mask-type="alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="212" height="749">
        <rect width="212" height="749" fill="url(#g-edge)"/>
      </mask>
    </defs>
    <g mask="url(#g-edge-mask)">${artwork}</g>`;
}

function whiteKey(pose: Pose, isG4: boolean): string {
  const { whiteBack: back, lip } = pose;
  const toe = isG4 ? pose.toe : pose.e4Toe;
  const shoulder = isG4 ? 437 + pose.frame / 2 : pose.shoulder;
  const paths = isG4 ? g4Paths : e4Paths;
  const { silhouette, rim, face } = paths(back, shoulder, lip, toe);
  const colors = isG4 ? pose.g4 : pose.white;
  const rows = [23, 39, 60, 95, 155, 290, 445, 525, 690];
  const artwork = `
    <defs>
      ${gradient('wall', 'x', [[3, '#5e4d3c'], [10, '#8c7660'], [24, '#af977e'],
        [70, '#b0987e'], [174, '#a78e74'], [196, '#90775e'], [206, '#584536']])}
      ${gradient('rim', 'y', [[back, '#8c7965'], [35, '#b6a18d'], [120, '#c8b7a7'],
        [shoulder - 18, '#e9dac8'], [shoulder + 25, '#fcf3e5'], [lip - 6, '#fff9ef'], [lip, '#d1bdaa']])}
      ${gradient('face', 'y', [[back + 4, '#897562'],
        ...rows.map((row, i) => [row, colors[i]] as const), [lip - 6, '#ecdfd2']])}
      <clipPath id="white-edge"><path d="${silhouette}"/></clipPath>
      ${gradient('toe-light', 'y', [[lip - 1, '#71513b'], [lip + 5, '#3a2717'], [toe, '#f4d4b0']])}
    </defs>
    <path d="${silhouette}" fill="url(#wall)"/>
    <rect x="3" y="${lip - 1}" width="206" height="${toe - lip + 1}"
      clip-path="url(#white-edge)" fill="url(#toe-light)" opacity=".24"/>
    <path d="${rim}" fill="url(#rim)"/>
    <path d="${face}" fill="url(#face)"/>
    ${isG4 ? seamBevel(shoulder, lip, 'g-left') + g4Shoulder(shoulder, pose.frame)
      + g4RightBevel(shoulder, lip) + g4Lip(pose) + g4Corner(lip)
      : e4Bevel(back, shoulder, lip, toe)}`;
  return isG4 && pose.frame > 0 ? g4LowerEdge(pose.frame, artwork) : artwork;
}

function d4Key(pose: Pose): string {
  const { whiteBack: back, lip, e4Toe: toe } = pose;
  const shoulder = 436 + pose.frame / 2;
  const rightShoulder = 437 + pose.frame / 2;
  // Both notches leave room for the neighboring black caps.
  const outline = `M 66 ${back} H 146 L 150 ${rightShoulder - 9}
    Q 150 ${rightShoulder} 162 ${rightShoulder} H 194
    C 204 ${rightShoulder} 208 ${rightShoulder + 8} 208 ${rightShoulder + 26}
    L 208.7 ${lip - 23} Q 208 ${lip - 12} 206 ${lip - 1}
    C 205 ${toe - 15} 198 ${toe} 184 ${toe}
    H 28 C 12 ${toe} 4 ${toe - 15} 3 ${lip - 18}
    L 4 ${shoulder + 20} Q 5 ${shoulder} 22 ${shoulder} H 50
    Q 62 ${shoulder} 62 ${shoulder - 13} Z`;
  const face = `M 72 ${back + 4} H 140 L 144 ${shoulder - 12}
    Q 144 ${rightShoulder + 6} 162 ${rightShoulder + 6} H 191
    Q 201 ${rightShoulder + 6} 201 ${rightShoulder + 20}
    L 201 ${lip - 28} C 200 ${lip - 13} 193 ${lip - 6} 181 ${lip - 5}
    H 31 Q 11 ${lip - 5} 10 ${lip - 23}
    L 11 ${shoulder + 22} Q 11 ${shoulder + 7} 23 ${shoulder + 7} H 50
    Q 68 ${shoulder + 7} 68 ${shoulder - 12} Z`;
  const lipEdge = `M 8 ${lip - 24} Q 10 ${lip - 4} 31 ${lip - 4}
    H 181 C 192 ${lip - 4} 199 ${lip - 9} 201 ${lip - 19} L 203 ${lip - 27}`;
  const frontWall = `${lipEdge} L 212 ${lip - 20} V ${toe} H 0 V ${lip - 16} Z`;
  // The highlight emerges below the cap and bends into the side bevel.
  const shoulderLight = `M 157 ${rightShoulder + 3} Q 163 ${rightShoulder + 4} 170 ${rightShoulder + 4}
    H 191 Q 203 ${rightShoulder + 4} 203 ${rightShoulder + 19}`;
  return `
    <defs>
      ${gradient('d-bevel', 'y', [[back, '#806c56'], [40, '#b8a594'], [155, '#d4c2b1'],
        [shoulder, '#e8d9c9'], [shoulder + 14, '#f6ebdf'], [lip - 24, '#f7ede2']])}
      ${gradient('d-face', 'y', [[back + 4, '#a18c77'], [20, '#a99a88'], [40, '#bcad9e'],
        [100, '#d3c7be'], [300, '#e8dfd6'], [435, '#efe5dc'], [525, '#f2e9df'],
        [680, '#f5ede3'], [lip - 5, '#f3e9df']])}
      ${gradient('d-front', 'y', [[lip - 24, '#f6ede3'], [lip - 12, '#f0e4d8'], [lip - 4, '#e8d7c7'],
        [lip + 2, '#ae987e'], [toe, '#bba48c']])}
      ${gradient('d-edge', 'x', [[2, '#796657'], [5, '#baa697'], [9, '#f8ede3'],
        [13, '#faf1e8'], [199, '#f2e7dc'], [202, '#fcf8f2'], [205, '#e6d5c6'], [209, '#a18c7b']])}
      ${gradient('d-shoulder-light', 'x', [[157, '#e9dbcc'], [172, '#fffbf4'],
        [190, '#fffaf3'], [203, '#e4d3c3']])}
      ${gradient('d-corner-shadow', 'x', [[181, 'rgba(122, 93, 70, 0)'], [193, 'rgba(122, 93, 70, .2)'],
        [202, 'rgba(106, 79, 56, .65)'], [208, 'rgba(88, 63, 44, .85)']])}
      <linearGradient id="d-corner-fade" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${lip - 22}" y2="${lip + 2}">
        <stop stop-color="white" stop-opacity="0"/><stop offset=".5" stop-color="white" stop-opacity=".2"/>
        <stop offset="1" stop-color="white"/>
      </linearGradient>
      <mask id="d-corner-mask" maskUnits="userSpaceOnUse" x="181" y="${lip - 22}" width="31" height="${toe - lip + 22}">
        <rect x="181" y="${lip - 22}" width="31" height="${toe - lip + 22}" fill="url(#d-corner-fade)"/>
      </mask>
      <clipPath id="d-outline"><path d="${outline}"/></clipPath>
    </defs>
    <g clip-path="url(#d-outline)">
      <rect width="212" height="749" fill="url(#d-bevel)"/>
      <rect y="${shoulder + 12}" width="212" height="${toe - shoulder - 12}" fill="url(#d-edge)"/>
      <path d="${face}" fill="url(#d-face)"/>
      <path d="${shoulderLight}" fill="none" stroke="url(#d-shoulder-light)" stroke-width="2.6" stroke-linecap="round"/>
      <path d="${frontWall}" fill="url(#d-front)"/>
      <path d="${frontWall}" fill="url(#d-corner-shadow)" mask="url(#d-corner-mask)"/>
      <path d="${lipEdge}" stroke="#fef9f2" stroke-width="2.6" fill="none"/>
    </g>`;
}

function a4Key(pose: Pose): string {
  const { whiteBack: back, lip, e4Toe: toe } = pose;
  const shoulder = 437 + pose.frame / 2;
  const leftShoulder = shoulder + 0.5 + pose.frame / 25;
  const shade = leftShoulder + (10 - pose.frame) * 0.025;
  // The G♯ notch is wider than the A♯ notch, so the neck sits right of center.
  const outline = `M 80 ${back} H 168 L 165 ${shoulder - 13}
    Q 164 ${shoulder} 177 ${shoulder} H 187 Q 202 ${shoulder} 202 ${shoulder + 19}
    L 202 ${lip - 23} Q 201 ${lip - 8} 200 ${lip + 3}
    C 199 ${toe - 12} 193 ${toe} 176 ${toe} H 25
    C 11 ${toe} 6 ${toe - 16} 3.5 ${lip - 22}
    L 5 ${leftShoulder + 20} C 5 ${leftShoulder + 6} 9 ${leftShoulder} 17 ${leftShoulder}
    H 65 Q 77 ${leftShoulder} 77 ${leftShoulder - 13} Z`;
  const face = `M 85 ${back + 4} H 162 L 159 ${shoulder - 12}
    Q 158 ${shoulder + 7} 177 ${shoulder + 7} H 186
    Q 195 ${shoulder + 7} 195 ${shoulder + 22} L 195 ${lip - 29}
    Q 194 ${lip - 5} 175 ${lip - 5} H 29 Q 11 ${lip - 5} 10 ${lip - 25}
    L 11 ${leftShoulder + 22} Q 11 ${leftShoulder + 5} 20 ${leftShoulder + 5} H 65
    Q 84 ${leftShoulder + 5} 83 ${leftShoulder - 12} Z`;
  const lipEdge = `M 9 ${lip - 25} C 10 ${lip - 13} 17 ${lip - 6} 31 ${lip - 4.5}
    H 174 C 184 ${lip - 4.5} 193 ${lip - 13} 197 ${lip - 26}`;
  const frontWall = `${lipEdge} L 206 ${lip - 20} V ${toe} H 0 V ${lip - 17} Z`;
  const shoulderLight = `M 8 ${leftShoulder + 17} Q 8 ${leftShoulder + 3} 19 ${leftShoulder + 3}
    H 64 Q 75 ${leftShoulder + 3} 79 ${leftShoulder - 5}`;
  const lipTint = Math.round(232 - Math.max(0, pose.frame - 10) * 1.8);
  return `
    <defs>
      ${gradient('a-bevel', 'y', [[back, '#806b56'], [40, '#b8a797'], [155, '#d6c6b7'],
        [shoulder, '#e8d9cb'], [shoulder + 14, '#f7ede2']])}
      ${gradient('a-face', 'y', [[back + 4, '#a08b75'], [20, '#a49484'], [40, '#b4a495'],
        [100, '#cbbfb6'], [300, '#e4dbd1'], [435, '#efe5dc'], [525, '#f2e9df'], [680, '#f4ebe2'],
        [lip - 5, '#f2e8de']])}
      ${gradient('a-side', 'x', [[3, '#87766a'], [5, '#cab5a1'], [9, '#fff8ef'], [13, '#faf1e8'],
        [193, '#f5eadf'], [197, '#fff7ed'], [201, '#c7ae98'], [203, '#796657']])}
      ${gradient('a-shoulder-light', 'x', [[8, '#d6c3b0'], [17, '#fcf2e7'],
        [61, '#fff9f0'], [79, '#e2d2c4']])}
      ${gradient('a-shoulder-shade', 'y', [[shade, '#514338'], [shade + 1.5, '#c4b5a7'],
        [shade + 3, '#f9eee2'], [shade + 6, '#e5dace'],
        [leftShoulder + 16, '#e9ded4'], [leftShoulder + 32, '#eee4da00']])}
      ${gradient('a-shoulder-fade', 'x', [[9, '#ffffff00'], [16, '#ffffff'],
        [30, '#ffffff'], [54, '#ffffff00']])}
      <mask id="a-shoulder-mask" mask-type="alpha" maskUnits="userSpaceOnUse"
        x="9" y="${leftShoulder}" width="45" height="32">
        <rect x="9" y="${leftShoulder}" width="45" height="32" fill="url(#a-shoulder-fade)"/>
      </mask>
      ${gradient('a-lip', 'y', [[lip - 25, '#f4e8db'], [lip - 6, '#fff6ec'],
        [lip, `rgb(${lipTint}, ${lipTint - 12}, ${lipTint - 24})`],
        [lip + 4, '#b49f89'], [toe, '#b7a089']])}
      ${gradient('a-lip-shade', 'x', [[3, 'rgba(86, 62, 44, .78)'], [13, 'rgba(105, 78, 55, .50)'],
        [31, 'rgba(122, 94, 70, 0)'], [174, 'rgba(122, 94, 70, 0)'],
        [192, 'rgba(105, 78, 55, .55)'], [203, 'rgba(86, 62, 44, .8)']])}
      <linearGradient id="a-lip-fade" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${lip - 23}" y2="${lip + 1}">
        <stop stop-color="white" stop-opacity="0"/><stop offset=".6" stop-color="white" stop-opacity=".28"/>
        <stop offset="1" stop-color="white"/>
      </linearGradient>
      <mask id="a-lip-mask" maskUnits="userSpaceOnUse" x="0" y="${lip - 25}" width="206" height="${toe - lip + 25}">
        <rect y="${lip - 25}" width="206" height="${toe - lip + 25}" fill="url(#a-lip-fade)"/>
      </mask>
      <clipPath id="a-outline"><path d="${outline}"/></clipPath>
    </defs>
    <g clip-path="url(#a-outline)">
      <rect width="206" height="749" fill="url(#a-bevel)"/>
      <rect y="${shoulder + 14}" width="206" height="${toe - shoulder - 14}" fill="url(#a-side)"/>
      <path d="${face}" fill="url(#a-face)"/>
      ${a4LeftBevel(leftShoulder, lip)}
      <path d="${shoulderLight}" fill="none" stroke="url(#a-shoulder-light)" stroke-width="2.3" stroke-linecap="round"/>
      <path d="M 9 ${leftShoulder + 32} V ${leftShoulder + 13}
        Q 9 ${leftShoulder + 1} 18 ${leftShoulder + 1} V ${Math.ceil(leftShoulder)} H 54 V ${leftShoulder + 32} Z"
        fill="url(#a-shoulder-shade)" mask="url(#a-shoulder-mask)"/>
      <path d="${frontWall}" fill="url(#a-lip)"/>
      <path d="${frontWall}" fill="url(#a-lip-shade)" mask="url(#a-lip-mask)"/>
      <path d="${lipEdge}" fill="none" stroke="#fff9f1" stroke-width="2"/>
    </g>`;
}

function b4Key(pose: Pose): string {
  const { whiteBack: back, lip, e4Toe: toe } = pose;
  const shoulder = 437.5 + pose.frame * 0.54;
  const outline = `M 88 ${back} H 187 Q 200 ${back} 201 ${back + 21}
    L 202 ${lip - 23} Q 201 ${lip - 7} 199 ${lip + 6}
    C 198 ${toe - 12} 190 ${toe} 174 ${toe} H 27
    C 11 ${toe} 6 ${toe - 16} 4 ${lip - 20}
    L 4.5 ${shoulder + 20} C 4.5 ${shoulder + 6} 9 ${shoulder} 17 ${shoulder} H 74
    Q 87 ${shoulder} 87 ${shoulder - 13} Z`;
  const face = `M 94 ${back + 4} H 183 Q 194 ${back + 4} 194 ${back + 23}
    L 195 ${lip - 29} Q 194 ${lip - 5} 173 ${lip - 5}
    H 30 Q 11 ${lip - 5} 10 ${lip - 25}
    L 11 ${shoulder + 22} Q 11 ${shoulder + 5} 20 ${shoulder + 5} H 74
    Q 93 ${shoulder + 5} 93 ${shoulder - 12} Z`;
  const lipEdge = `M 9 ${lip - 25} C 10 ${lip - 13} 17 ${lip - 6} 31 ${lip - 4.5}
    H 173 C 184 ${lip - 4.5} 191 ${lip - 14} 196 ${lip - 25}`;
  const frontWall = `${lipEdge} L 204 ${lip - 18} V ${toe} H 0 V ${lip - 16} Z`;
  const shoulderLight = `M 8 ${shoulder + 17} Q 8 ${shoulder + 3} 19 ${shoulder + 3}
    H 73 Q 84 ${shoulder + 3} 89 ${shoulder - 5}`;
  const lipTint = Math.round(233 - Math.max(0, pose.frame - 10) * 1.8);
  return `
    <defs>
      ${gradient('b-bevel', 'y', [[back, '#806b56'], [40, '#b9a797'], [155, '#d6c6b7'],
        [shoulder, '#e8d9cb'], [shoulder + 14, '#f7ede2']])}
      ${gradient('b-face', 'y', [[back + 4, '#a08b75'], [20, '#a08f7e'], [40, '#b4a495'],
        [100, '#c9bdb4'], [300, '#e4dbd2'], [430, '#f0e7df'], [525, '#f4ede5'],
        [680, '#f5ede4'], [lip - 5, '#f3e9df']])}
      ${gradient('b-side', 'x', [[3, '#8a7869'], [5, '#c4ae9a'], [9, '#fff8ef'], [13, '#faf1e8'],
        [193, '#f3e9df'], [197, '#fdf5ec'], [201, '#bba48f'], [204, '#715e50']])}
      ${gradient('b-shoulder-light', 'x', [[8, '#d6c3b0'], [17, '#fcf2e7'],
        [72, '#fff9f0'], [89, '#e2d2c4']])}
      ${gradient('b-front', 'y', [[lip - 25, '#f4e8db'], [lip - 6, '#fff6ec'],
        [lip, `rgb(${lipTint}, ${lipTint - 12}, ${lipTint - 24})`],
        [lip + 4, '#b49f89'], [toe, '#bba58c']])}
      ${gradient('b-lip-shade', 'x', [[3, 'rgba(86, 62, 44, .78)'], [13, 'rgba(105, 78, 55, .50)'],
        [31, 'rgba(122, 94, 70, 0)'], [174, 'rgba(122, 94, 70, 0)'],
        [192, 'rgba(105, 78, 55, .55)'], [201, 'rgba(86, 62, 44, .8)']])}
      <linearGradient id="b-lip-fade" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${lip - 23}" y2="${lip + 1}">
        <stop stop-color="white" stop-opacity="0"/><stop offset=".6" stop-color="white" stop-opacity=".28"/>
        <stop offset="1" stop-color="white"/>
      </linearGradient>
      <mask id="b-lip-mask" maskUnits="userSpaceOnUse" x="0" y="${lip - 25}" width="204" height="${toe - lip + 25}">
        <rect y="${lip - 25}" width="204" height="${toe - lip + 25}" fill="url(#b-lip-fade)"/>
      </mask>
      <clipPath id="b-outline"><path d="${outline}"/></clipPath>
    </defs>
    <g clip-path="url(#b-outline)">
      <rect width="204" height="749" fill="url(#b-bevel)"/>
      <rect y="${shoulder + 14}" width="204" height="${toe - shoulder - 14}" fill="url(#b-side)"/>
      <path d="${face}" fill="url(#b-face)"/>
      <path d="${shoulderLight}" fill="none" stroke="url(#b-shoulder-light)" stroke-width="2.2" stroke-linecap="round"/>
      <path d="${frontWall}" fill="url(#b-front)"/>
      <path d="${frontWall}" fill="url(#b-lip-shade)" mask="url(#b-lip-mask)"/>
      <path d="${lipEdge}" fill="none" stroke="#fff9f1" stroke-width="2"/>
    </g>`;
}

function f4Key(pose: Pose): string {
  const { whiteBack: back, lip, e4Toe: toe } = pose;
  const shoulder = 435 + pose.frame / 2;
  // The straight left side faces E4. F♯4 sits in the tapered right notch.
  const outline = `M 34 ${back} H 134 Q 146 ${back} 147 ${back + 34}
    L 141 ${shoulder - 12} Q 140 ${shoulder} 154 ${shoulder}
    H 189 Q 207 ${shoulder} 207 ${shoulder + 26}
    L 205 ${lip - 18} C 205 ${toe - 13} 199 ${toe} 181 ${toe}
    H 28 C 14 ${toe} 8.5 ${lip + 1} 4 ${lip - 17}
    L 4 ${back + 71} C 4 ${back + 22} 7 ${back} 34 ${back} Z`;
  const face = `M 35 ${back + 4} H 130 Q 139 ${back + 4} 139 ${back + 36}
    L 134 ${shoulder - 14} Q 133 ${shoulder + 9} 154 ${shoulder + 9}
    H 187 Q 198 ${shoulder + 9} 198 ${shoulder + 27}
    L 195 ${lip - 26} Q 193 ${lip - 6} 174 ${lip - 6} H 32
    Q 13 ${lip - 6} 13 ${lip - 30} L 13 ${back + 69}
    Q 14 ${back + 4} 35 ${back + 4} Z`;
  // Follow the outer edge so the shading turns with the back and front corners.
  const leftEdge = `M 18 ${back + 6} C 7 ${back + 12} 4 ${back + 35} 4 ${back + 71}
    L 4 ${lip - 17} C 8.5 ${lip + 1} 14 ${toe} 28 ${toe}`;
  const crest = `M 11 ${back + 38} C 10 126 8.7 209 9.7 ${lip - 37}
    Q 10 ${lip - 6} 32 ${lip - 4} H 174
    Q 192 ${lip - 4} 197 ${lip - 27} L 199 ${shoulder + 32}`;
  const front = `M 10 ${lip - 27} Q 13 ${lip - 5} 32 ${lip - 4} H 174
    Q 192 ${lip - 4} 197 ${lip - 27} Q 201 ${lip - 11} 200 ${lip + 1}
    L 190 ${toe} H 3 Z`;
  // The C/F notch picks up a thin reflection just below the cap. Its peak
  // travels a little farther in the first half of the stroke.
  const shine = shoulder + 5.5 + Math.min(pose.frame, 20 - pose.frame) * 0.1;
  // Blend both ends into the vertical walls while keeping the horizontal rim sharp.
  const start = shoulder - 56;
  const end = shoulder + 72;
  const notch = `M 136 ${start} V ${shoulder - 14} Q 136 ${shine} 154 ${shine}
    H 185 Q 199 ${shine} 199 ${shoulder + 24} L 198.5 ${end}`;
  const notchEdge = `M 141.25 ${start} V ${shoulder - 14} Q 141.25 ${shine - 5} 154 ${shine - 5}
    H 185 Q 204 ${shine - 5} 204 ${shoulder + 24} V ${end}`;
  const rimPaint = (id: string, left: string, center: string, right: string) =>
    gradient(id, 'y', [[start, left + '00'], [shoulder - 28, left], [shoulder - 7, left], [shoulder - 2, center],
      [shine + 5, center], [shoulder + 16, right], [shoulder + 40, right], [end, right + '00']]);
  const top = pose.frame / 20;
  const tint = Math.round(196 - top * 7);
  return `
    <defs>
      ${rimPaint('f-notch-base', '#e1d7cd', '#ece3da', '#efe6dc')}
      ${rimPaint('f-notch-light', '#f4eade', '#fffdf8', '#fcf6ef')}
      ${rimPaint('f-notch-wall', '#a38f80', '#b8aa9d', '#bba48f')}
      ${rimPaint('f-notch-edge', '#907967', '#211914', '#ad9680')}
      ${gradient('f-wall', 'x', [[4, '#a99583'], [5.5, '#ebdacc'], [7.5, '#dccbbb'], [12, '#f3e8dc'],
        [25, '#b39b82'], [175, '#b39b82'], [195, '#977c65'], [204, '#785e48'], [207, '#66584e']])}
      ${gradient('f-left-slope', 'y', [[back, '#866e58'], [30, '#b0a090'], [95, '#cbbbab'],
        [155, '#d7c8ba'], [300, '#e8dbd0'], [450, '#f0e5da'], [lip - 23, '#ede0d4'],
        [lip - 3, '#ccbaaa'], [lip + 6, '#a38a73'], [toe, '#a1866d']])}
      ${gradient('f-left-wall', 'y', [[back, '#4d3e2f'], [30, '#89735f'], [95, '#ae9b8a'],
        [155, '#c4ae9a'], [300, '#d9c5b4'], [450, '#e7d4c3'], [lip - 23, '#e1cbb7'],
        [lip - 7, '#ac8d72'], [lip + 5, '#8a6e54'], [toe, '#786147']])}
      ${gradient('f-left-shadow', 'y', [[back, '#38291d'], [95, '#6d5949'], [300, '#a19083'],
        [450, '#b6a394'], [lip - 23, '#b5a192'], [lip - 7, '#896d56'], [toe, '#66513e']])}
      ${gradient('f-face', 'y', [[back + 4, '#8e7c68'], [23, `rgb(${tint - 14}, ${tint - 28}, ${tint - 42})`],
        [39, '#c2b2a1'], [95, '#d9cec4'], [155, '#e1d6cd'], [290, '#ebe2d8'], [445, '#f1e8df'],
        [525, '#f3eae1'], [685, '#f2e9df'], [lip - 13, '#eee4da'], [lip - 6, '#f4e9de']])}
      ${gradient('f-crest', 'y', [[back + 38, '#b8a491'], [100, '#e4d7cc'], [155, '#eee3d7'], [330, '#f8ede3'],
        [620, '#fdf9f2'], [lip - 4, '#fffaf3']])}
      ${gradient('f-front', 'y', [[lip - 25, '#f6ede3'], [lip - 7, '#ecdbcb'], [lip - 2, '#cbb6a2'],
        [lip + 3, '#ad987e'], [toe, '#b59f87']])}
      <clipPath id="f-outline"><path d="${outline}"/></clipPath>
    </defs>
    <g clip-path="url(#f-outline)">
      <rect width="210" height="749" fill="url(#f-wall)"/>
      <path d="${face}" fill="url(#f-face)"/>
      <path d="${front}" fill="url(#f-front)"/>
      <g fill="none" stroke-linecap="round">
        <path d="${leftEdge}" stroke="url(#f-left-slope)" stroke-width="19"/>
        <path d="${leftEdge}" stroke="url(#f-left-wall)" stroke-width="11"/>
        <path d="${leftEdge}" stroke="url(#f-left-shadow)" stroke-width="2.6"/>
      </g>
      <g fill="none" stroke-linecap="round">
        <path d="${notch}" stroke="url(#f-notch-base)" stroke-width="12"/>
        <path d="${notch}" stroke="url(#f-notch-light)" stroke-width="3"/>
        <path d="${notchEdge}" stroke="url(#f-notch-wall)" stroke-width="7"/>
        <path d="${notchEdge}" stroke="url(#f-notch-edge)" stroke-width="4"/>
      </g>
      <path d="${crest}" fill="none" stroke="url(#f-crest)" stroke-width="3.4"/>
      ${seamBevel(shoulder, lip, 'f-right')}
    </g>`;
}

function reflectionLayer(id: string, x: number, bounds: string, colors: readonly string[],
  fade?: readonly (readonly [number, string])[]): string {
  const fill = gradient(id, 'x', colors.map((color, i) => [x + i + 0.5, color]));
  if (!fade) return `<defs>${fill}</defs><rect ${bounds} fill="url(#${id})"/>`;
  return `
    <defs>
      ${fill}
      ${gradient(id + '-fade', 'y', fade)}
      <mask id="${id}-mask" mask-type="alpha" maskUnits="userSpaceOnUse" ${bounds}>
        <rect ${bounds} fill="url(#${id}-fade)"/>
      </mask>
    </defs>
    <rect ${bounds} fill="url(#${id})" mask="url(#${id}-mask)"/>`;
}

// Blend horizontal sections as the two reflections drift down the bevel.
// Each new section takes over from the preceding one at its own height.
type ReflectionSection = readonly [number, readonly string[]];

function reflectionBand(id: string, x: number, start: number, end: number,
  sections: readonly ReflectionSection[], [fadeIn, fadeOut] = [start < 100 ? 40 : 8, 9]): string {
  const bounds = `x="${x}" y="${start}" width="${sections[0][1].length}" height="${end - start}"`;
  const fade = id + '-fade';
  const layers = sections.map(([y, colors], i) =>
    reflectionLayer(`${id}-${i}`, x, bounds, colors,
      i ? [[sections[i - 1][0], 'transparent'], [y, 'white']] : undefined));
  return `
    <defs>
      ${gradient(fade, 'y', [[start, 'transparent'], [start + fadeIn, 'white'],
        [end - fadeOut, 'white'], [end, 'transparent']])}
      <mask id="${id}-mask" mask-type="alpha" maskUnits="userSpaceOnUse" ${bounds}>
        <rect ${bounds} fill="url(#${fade})"/>
      </mask>
    </defs>
    <g mask="url(#${id}-mask)">${layers.join('')}</g>`;
}

// F♯ catches the light closer to the outer edge. On A♯ the groove between
// the two highlights stays deep and straight almost to the front turn.
function blackReflections(frame: number, rim: number, capEnd: number, isAs4: boolean): string {
  const upper = frame * 0.45;
  const lower = frame * 0.6;
  const wall: ReflectionSection[] = isAs4 ? [
    [44 + upper, ['#040404', '#030303', '#020202', '#010101', '#000000', '#010101', '#040404', '#0a0a0a', '#121212', '#191919']],
    [80 + upper, ['#030303', '#030303', '#030303', '#020202', '#010101', '#040404', '#0c0c0c', '#171717', '#202022', '#212123']],
    [140 + upper, ['#040404', '#040404', '#010101', '#010101', '#040404', '#0d0d0d', '#1e1e1e', '#2d2d2d', '#343434', '#303030']],
    [210 + lower, ['#050505', '#030303', '#010101', '#030303', '#101010', '#242424', '#333333', '#383838', '#383838', '#343434']],
    [260 + lower, ['#040404', '#020202', '#060606', '#131313', '#242424', '#303030', '#393939', '#3b3b3b', '#383838', '#323232']],
    [315 + lower, ['#030303', '#020202', '#0b0b0b', '#202020', '#343434', '#424242', '#4c4c4c', '#505050', '#434343', '#2d2d2d']],
    [rim, ['#020202', '#020202', '#0d0d0c', '#272625', '#403f3d', '#52504e', '#5c5a58', '#5b5957', '#494745', '#2f2d2b']],
    [rim + 38, ['#010101', '#000000', '#0a0a09', '#222120', '#3f3e3b', '#54524f', '#555350', '#464341', '#353330', '#2d2b28']],
    [capEnd - 15, ['#020202', '#000000', '#080807', '#1c1b19', '#363530', '#4b4945', '#454340', '#2f2d2a', '#21201e', '#201e1c']],
  ] : [
    [44 + upper, ['#040404', '#030303', '#020202', '#010101', '#000000', '#010101', '#040404', '#0a0a0a', '#121212', '#191919']],
    [80 + upper, ['#030303', '#010101', '#010101', '#010101', '#000000', '#000000', '#070707', '#161616', '#222222', '#252525']],
    [130 + upper, ['#040404', '#030303', '#010101', '#000000', '#000000', '#070707', '#191919', '#303030', '#393939', '#313131']],
    [165 + upper, ['#030303', '#040404', '#010101', '#000000', '#050505', '#181818', '#2c2c2c', '#383838', '#353535', '#292929']],
    [200 + lower, ['#030303', '#040404', '#000000', '#000000', '#0f0f0f', '#2b2b2b', '#3d3d3d', '#3b3b3b', '#292929', '#171717']],
    [245 + lower, ['#020202', '#010101', '#070707', '#161616', '#2d2d2d', '#414141', '#474747', '#3b3b3b', '#1e1e1e', '#070707']],
    [285 + lower, ['#010101', '#010101', '#111111', '#2e2e2e', '#464646', '#505050', '#454545', '#313131', '#151515', '#090909']],
    [320 + lower, ['#000000', '#0a0a0a', '#242424', '#444444', '#595959', '#575757', '#3d3d3d', '#1f1f1f', '#0d0d0d', '#1c1c1c']],
    [rim, ['#020202', '#121211', '#302f2e', '#52504f', '#615f5d', '#595755', '#42403e', '#2b2927', '#211f1d', '#272523']],
    [rim + 35, ['#000000', '#090908', '#292826', '#51504e', '#615f5d', '#53514e', '#403e3c', '#33312e', '#282623', '#211f1c']],
    [capEnd - 15, ['#000000', '#000000', '#171614', '#44423f', '#5b5956', '#514f4c', '#3b3936', '#292724', '#22201d', '#252320']],
  ];
  const ridge: ReflectionSection[] = isAs4 ? [
    [44 + upper, ['#111112', '#0e0e0f', '#09090a', '#080809', '#0e0f11', '#181a1d', '#24262a', '#292b30', '#25272c', '#1f2126']],
    [86 + upper, ['#1a1a1b', '#111112', '#070709', '#08080a', '#1a1b1f', '#383941', '#474951', '#43454d', '#34353b', '#27292f']],
    [130 + upper, ['#212121', '#131313', '#0a0a0b', '#101113', '#303135', '#595b61', '#686a72', '#54565e', '#363840', '#23252b']],
    [165 + upper, ['#202020', '#0e0e0e', '#0a0a0b', '#1a1b1d', '#44454a', '#6e7076', '#73757c', '#51535b', '#2d2f36', '#1c1e24']],
    [200 + lower, ['#1f1f1f', '#070707', '#0b0b0c', '#2e2f32', '#626469', '#878990', '#7e8087', '#4e5057', '#26282e', '#1d1f25']],
    [245 + lower, ['#181818', '#000000', '#121214', '#4a4b50', '#83858b', '#9799a0', '#7a7c83', '#41434a', '#1c1e24', '#1d1f25']],
    [290 + lower, ['#0e0e0e', '#000000', '#1d1d1f', '#66676c', '#9b9da3', '#9b9da4', '#707279', '#383a40', '#1c1e24', '#26282e']],
    [320 + lower, ['#0c0c0d', '#000000', '#28282a', '#797a7f', '#acaeb5', '#a3a5ac', '#72747b', '#3e4047', '#272930', '#33353b']],
    [rim - 17, ['#0b0b0c', '#000000', '#202022', '#696a70', '#b3b5bc', '#ced1d9', '#afb1b9', '#686a71', '#373940', '#32343a']],
    [rim - 12, ['#121213', '#020203', '#19191b', '#5a5c60', '#9c9fa6', '#bec1c8', '#c9ccd4', '#bfc2c9', '#a0a3ab', '#74777e']],
    [rim - 8, ['#1a1a1b', '#141415', '#161618', '#292a2d', '#595c62', '#989ba2', '#bfc1c8', '#bfc1c8', '#b3b6bc', '#acaeb5']],
    [rim - 4, ['#1b1b1b', '#1a1a1b', '#222225', '#2b2c2f', '#323336', '#333436', '#424447', '#626468', '#92959b', '#abaeb4']],
  ] : [
    [44 + upper, ['#19191a', '#161617', '#101011', '#0b0c0d', '#0f1012', '#181a1d', '#24262a', '#292b30', '#25272c', '#1f2126']],
    [86 + upper, ['#232325', '#1d1d1e', '#131315', '#0e0f11', '#1c1d21', '#37383f', '#464850', '#41434b', '#33343b', '#25272d']],
    [130 + upper, ['#1f1f20', '#131313', '#131315', '#222327', '#414348', '#5d5f66', '#5a5c63', '#3c3e45', '#25272e', '#23252b']],
    [165 + upper, ['#141414', '#0b0b0b', '#1f1f21', '#48494e', '#676970', '#6b6d74', '#52545b', '#2e3037', '#1c1e25', '#22242a']],
    [200 + lower, ['#0b0b0b', '#131315', '#3e3e41', '#707278', '#81838a', '#63656c', '#3a3c43', '#1c1e25', '#15171d', '#202228']],
    [245 + lower, ['#131315', '#434346', '#78797f', '#91939a', '#7b7d84', '#45474e', '#202228', '#1e2026', '#25272d', '#282a30']],
    [280 + lower, ['#2a2a2c', '#6a6b70', '#96989e', '#93959c', '#686a71', '#33353b', '#1b1d23', '#26282f', '#33353c', '#303238']],
    [320 + lower, ['#5b5c60', '#a4a6ad', '#b5b7bf', '#84868d', '#4c4e55', '#33353c', '#32343a', '#3d3f45', '#474950', '#44464c']],
    [rim - 19, ['#5d5e62', '#aaacb3', '#c1c3cb', '#a1a3ab', '#75777f', '#51535b', '#393b42', '#3e4046', '#4a4c52', '#47494f']],
  ];
  // Keep the reflection inside the rounded, fully opaque part of the foot.
  const foot = Math.floor(capEnd);
  return `
    <defs>
      <clipPath id="wall-foot">
        <path d="M 4 0 H 14 V ${foot - 5} H 10 V ${foot - 7} H 8 V ${foot - 9} H 7 V ${foot - 10} H 6 V ${foot - 11} H 5 V ${foot - 14} H 4 Z"/>
      </clipPath>
    </defs>
    <g clip-path="url(#wall-foot)">
      ${reflectionBand('black-wall', 4, 35 + upper, foot - 5, wall)}
    </g>` +
    reflectionBand('black-ridge', 14, 35 + upper, isAs4 ? rim + 1 : rim - 10, ridge);
}

function leftRimArc(x: number, y: number): string {
  return `
    <radialGradient id="rim-left-arc" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1.3"
      gradientTransform="translate(${x} ${y}) scale(16.8 15.8)">
      <stop offset=".51" stop-color="#44444b"/>
      <stop offset=".59" stop-color="#33333a"/>
      <stop offset=".64" stop-color="#48494e"/>
      <stop offset=".73" stop-color="#a8a8ad"/>
      <stop offset=".76" stop-color="#d0cfd4"/>
      <stop offset=".81" stop-color="#c1c0c5"/>
      <stop offset=".855" stop-color="#747579"/>
      <stop offset=".92" stop-color="#303036"/>
      <stop offset="1" stop-color="#202127"/>
    </radialGradient>`;
}

// Paint the full straight run with one gradient across its thickness.
// Overlap the turns only at the ends so the stroke underneath cannot
// break through between neighboring sections.
function frontRimStrip(front: number, isAs4: boolean): string {
  const left = isAs4 ? 28 : 29;
  const right = isAs4 ? 80 : 76;
  const strip = `x="${left}" y="-9" width="${right - left}" height="15"`;
  return `
    <defs>
      ${gradient('rim-front-light', 'y', [[front - 9, '#48494e'], [front - 7.6, '#4c4d52'],
        [front - 5.6, '#3c3d42'], [front - 4.6, '#4b4c51'], [front - 3.55, '#717276'],
        [front - 2.45, '#88898d'], [front - 1.55, '#7e8084'], [front - 1, '#686a6e'],
        [front + 0.45, '#212225'], [front + 1.35, '#070709'], [front + 2, '#080809'],
        [front + 3.25, '#121212']])}
      <radialGradient id="rim-front-reflection" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1"
        gradientTransform="translate(52 ${front + 2.5}) scale(14 2.8)">
        <stop stop-color="#292a2c" stop-opacity=".17"/>
        <stop offset="1" stop-color="#292a2c" stop-opacity="0"/>
      </radialGradient>
      ${gradient('rim-front-join', 'y', [[front - 9, '#45464a'], [front - 6.9, '#303136'],
        [front - 5.6, '#4b4c51'], [front - 4.5, '#79797d'], [front - 3.35, '#bdbdc1'],
        [front - 2.65, '#bab9bd'], [front - 1.5, '#75757b'], [front - 0.5, '#37393e'],
        [front + 0.55, '#191b1d'], [front + 1.4, '#0b0b0c'], [front + 2.5, '#0a0a0b'],
        [front + 4, '#101010']])}
      <radialGradient id="rim-join-shade" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1"
        gradientTransform="translate(34.5 ${front - 5.9}) scale(4.5 2)">
        <stop stop-opacity=".2"/>
        <stop offset="1" stop-opacity="0"/>
      </radialGradient>
      ${gradient('rim-join-fade', 'x', [[30, 'white'], [35, 'rgba(255, 255, 255, .32)'], [39, 'transparent']])}
      <mask id="rim-join-mask" mask-type="alpha" maskUnits="userSpaceOnUse" ${strip}>
        <rect ${strip} fill="url(#rim-join-fade)"/>
      </mask>
      ${gradient('rim-front-right', 'y', [[front - 9, '#434347'], [front - 6.4, '#38393e'],
        [front - 5.5, '#393a3e'], [front - 4.5, '#5b5c60'], [front - 3.5, '#86878b'],
        [front - 2.7, '#929397'], [front - 1.5, '#6c6d71'], [front - 0.5, '#3d3f43'],
        [front + 0.5, '#191b1d'], [front + 1.35, '#07080a'], [front + 2.5, '#08090a'],
        [front + 3.55, '#0f0f10']])}
      ${gradient('rim-right-join-fade', 'x', [[isAs4 ? 72 : 65, 'transparent'], [76, 'white']])}
      <mask id="rim-right-join-mask" mask-type="alpha" maskUnits="userSpaceOnUse" ${strip}>
        <rect ${strip} fill="url(#rim-right-join-fade)"/>
      </mask>
      ${gradient('rim-front-fade', 'x', [[left, 'transparent'], [31, 'white'],
        [right - 2, 'white'], [right, 'transparent']])}
      <mask id="rim-front-mask" mask-type="alpha" maskUnits="userSpaceOnUse" ${strip}>
        <rect ${strip} fill="url(#rim-front-fade)"/>
      </mask>
    </defs>
    <g mask="url(#rim-front-mask)">
      <rect ${strip} fill="url(#rim-front-light)"/>
      <rect ${strip} fill="url(#rim-front-join)" mask="url(#rim-join-mask)"/>
      <rect ${strip} fill="url(#rim-join-shade)"/>
      <rect ${strip} fill="url(#rim-front-right)" mask="url(#rim-right-join-mask)"/>
      <rect ${strip} fill="url(#rim-front-reflection)"/>
    </g>`;
}

function asRimReflections(frame: number, rim: number): string {
  // The crest moves slightly faster than the rim early in the press.
  const turn = 347.5 + 0.8 * frame - 0.008 * frame * frame;
  const crest = turn + 2 + frame * (0.055 - 0.0025 * frame);
  const front = crest + 2.45 - rim;
  return asFrontRim(turn) + asInnerCorner(turn) + asRightBevel(rim) + asSideHighlight(frame) +
    `<g transform="translate(0 ${rim})">
      ${frontRimStrip(front, true)}
      ${asLeftRim(front)}
    </g>` + asCornerReflection(rim + front) + asRimJoin(rim + front);
}

// The highlight on the side fans out before it rounds the corner. Keep
// its shading tied to the moving crest, clear of the straight strip.
function asCornerReflection(front: number): string {
  const highlightShade = Math.min(0.034, (front - 351.95) * 0.003);
  const highlightTint = Math.min(0.022, Math.max(0, front - 359) * 0.005);
  return reflectionBand('as-corner-reflection', 17, 333, 370, [
    [front - 27, ['#77797e', '#adafb5', '#a8aab0', '#7b7d83', '#43454b', '#292b31', '#383a40', '#45474d', '#42444a', '#404247']],
    [front - 19, ['#6e7076', '#b0b2b8', '#c2c4cb', '#97999f', '#55575d', '#2f3137', '#34363c', '#424348', '#434449', '#424347']],
    [front - 16, ['#66686e', '#afb1b7', '#d0d2d8', '#b0b2b8', '#6c6e74', '#3c3e44', '#313339', '#3b3c41', '#424348', '#424347']],
    [front - 14, ['#606268', '#a5a7ad', '#cdced5', '#c4c6cc', '#97999f', '#5d5f65', '#37393f', '#2d2e33', '#393a3f', '#424348']],
    [front - 12, ['#5d5f65', '#9c9ea4', '#bfc1c7', '#cacbd1', '#bfc1c7', '#9b9da3', '#6c6e74', '#47484e', '#303137', '#38393e']],
    [front - 9, ['#404248', '#808288', '#b9bbc1', '#cacbd1', '#babcc2', '#adafb5', '#afb1b7', '#a1a2a8', '#76777d', '#4b4c52']],
    [front - 7, ['#22242a', '#515359', '#87898f', '#adafb5', '#babcc2', '#b7b9bf', '#afb1b7', '#adaeb4', '#acadb3', '#97989e']],
    [front - 5, ['#2a2b30', '#2e3036', '#3c3e44', '#595b61', '#898b91', '#adafb5', '#b9bbc1', '#b8b9bf', '#babbc1', '#b6b7bd']],
    [front - 3, ['#2d2e31', '#313236', '#2e3036', '#282a30', '#32343a', '#4b4d53', '#75777d', '#97989e', '#afb0b6', '#b4b5bb']],
    [front - 1, ['#2a2b30', '#303135', '#303135', '#2e3035', '#2e3035', '#292a2f', '#28292e', '#202125', '#303136', '#424348']],
    [front + 2, ['#292a2d', '#2e2f32', '#2e2f32', '#2e2f32', '#303134', '#313235', '#323336', '#323336', '#303134', '#242528']],
    [front + 6, ['#2a2b2e', '#2d2e31', '#2b2c2f', '#292a2c', '#232426', '#151618', '#0f1012', '#111214', '#0f1012', '#101113']],
    [front + 11, ['#2b2c2f', '#292a2d', '#202123', '#17181a', '#151618', '#17181a', '#191a1c', '#1a1b1d', '#1a1b1d', '#1a1b1d']],
  ], [4, 4]) + `
    <defs>
      ${gradient('as-corner-shadow', 'y', [
        [front - 12.4, 'transparent'], [front - 11.4, 'rgba(5,0,9,.23)'],
        [front - 10.4, 'rgba(5,0,9,.34)'], [front - 9.4, 'rgba(5,0,9,.17)'],
        [front - 8.5, 'transparent'], [front - 5.6, 'transparent'],
        [front - 5.44, `rgba(58,0,9,${highlightShade})`], [front - 4.95, 'transparent'],
        [front - 4.44, `rgba(136,90,7,${highlightTint})`], [front - 4.2, 'transparent']])}
      ${gradient('as-corner-glint', 'y', [
        [front - 8.4, 'rgba(248,236,250,0)'], [front - 7.4, 'rgba(248,236,250,.06)'],
        [front - 6.9, 'rgba(248,236,241,.035)'], [front - 6.45, 'rgba(254,236,231,.08)'],
        [front - 5.65, 'rgba(254,236,231,0)']])}
    </defs>
    <rect x="26" y="333" width="1" height="37" fill="url(#as-corner-shadow)"/>
    <rect x="26" y="333" width="1" height="37" fill="url(#as-corner-glint)"/>`;
}

// Narrow the crest toward the straight strip while keeping the shadow
// beneath the curved end softer than the one under the flat rim.
function asRimJoin(front: number): string {
  const join = reflectionBand('as-rim-join', 27, 346, 370, [
    [front - 12, ['#434449', '#414247', '#414247', '#424348', '#424348', '#424348', '#424348']],
    [front - 9.5, ['#2d2d33', '#37383e', '#3e3f45', '#424348', '#424348', '#424348', '#424348']],
    [front - 8.5, ['#3f3f45', '#303137', '#33343a', '#393a40', '#404146', '#424348', '#424348']],
    [front - 7.5, ['#69696f', '#48484f', '#35343c', '#2f2e35', '#2f2e35', '#35353b', '#393b40']],
    [front - 5.5, ['#a8a7ad', '#9c9ba1', '#87868d', '#717177', '#5b5c61', '#4e4e53', '#44454a']],
    [front - 4.5, ['#bcbbc0', '#bcbdc1', '#b4b4b9', '#a4a5a9', '#8e8f93', '#7b7d81', '#6c6d72']],
    [front - 3.4, ['#bdbdc1', '#c1c2c7', '#c2c2c7', '#bdbec3', '#b3b4b9', '#a6a8ad', '#98999f']],
    [front - 2.5, ['#a09fa4', '#a6a6ac', '#a9a9af', '#aaabb1', '#a9a9b0', '#a4a6ab', '#9d9ea4']],
    [front - 0.5, ['#403d44', '#45444b', '#44434a', '#403f46', '#3d3c43', '#3d3c42', '#3f4146']],
    [front + 0.5, ['#312f34', '#27252a', '#262529', '#222225', '#1e1d22', '#1c1c20', '#1c1d21']],
    [front + 2.5, ['#1e1e21', '#121113', '#0e0e0f', '#0b0b0c', '#09090a', '#080909', '#080809']],
    [front + 4.5, ['#151416', '#0d0c0c', '#0c0b0c', '#0b0a0c', '#0a0b0a', '#0b0b0b', '#0c0c0c']],
    [front + 8, ['#1a1919', '#181717', '#171716', '#171716', '#161615', '#151415', '#151515']],
  ], [1, 2]);
  const bounds = 'x="27" y="346" width="7" height="24"';
  return `
    <defs>
      ${gradient('as-join-fade', 'x', [[31, 'white'], [34, 'transparent']])}
      <mask id="as-join-mask" mask-type="alpha" maskUnits="userSpaceOnUse" ${bounds}>
        <rect ${bounds} fill="url(#as-join-fade)"/>
      </mask>
    </defs>
    <g mask="url(#as-join-mask)">${join}</g>`;
}

// Ease the arc into the side highlight and the straight strip on either end.
function asLeftRim(front: number): string {
  const bounds = 'x="17" y="-19" width="17" height="25"';
  return `
    <defs>
      ${leftRimArc(34.5, front - 18.55)}
      <radialGradient id="as-arc-glint" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1"
        gradientTransform="translate(24.2 ${front - 6.2}) rotate(43) scale(7.7 4.1)">
        <stop stop-color="#bfc0c6" stop-opacity=".85"/>
        <stop offset=".55" stop-color="#bfc0c6" stop-opacity=".63"/>
        <stop offset="1" stop-color="#bfc0c6" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="as-arc-fade" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1"
        gradientTransform="translate(25 ${front - 8}) scale(8 11)">
        <stop offset=".62" stop-color="white"/>
        <stop offset="1" stop-color="white" stop-opacity="0"/>
      </radialGradient>
      <mask id="as-arc-mask" mask-type="alpha" maskUnits="userSpaceOnUse" ${bounds}>
        <rect ${bounds} fill="url(#as-arc-fade)"/>
      </mask>
    </defs>
    <g mask="url(#as-arc-mask)">
      <rect ${bounds} fill="url(#rim-left-arc)"/>
      <rect ${bounds} fill="url(#as-arc-glint)"/>
    </g>`;
}

// Keep the narrow highlight and its shadow together down the right side.
// They meet the moving corner farther out than the shared rim stroke.
function asSideHighlight(frame: number): string {
  const shift = frame * 0.55;
  return reflectionBand('as-side-highlight', 86, 72, 336, [
    [80, [
      '#24262a', '#24262a', '#24262a', '#24262a', '#24262a', '#24262a', '#24262a', '#24262a', '#24262a',
      '#24262a', '#232529', '#222428', '#212327', '#1d1f23', '#191b1e', '#151618', '#131415', '#151617',
    ]],
    [110, [
      '#26282e', '#26282e', '#26282e', '#26282e', '#26282e', '#26282e', '#25272d', '#23252b', '#23252b',
      '#26282e', '#2b2d33', '#2f3137', '#2b2d33', '#1e2025', '#141519', '#0d0e10', '#101113', '#191a1c',
    ]],
    [145, [
      '#27292f', '#27292f', '#27292f', '#282a30', '#27292f', '#26282e', '#25272d', '#23252b', '#292b31',
      '#34363c', '#3a3c42', '#37393f', '#292b31', '#15171c', '#0a0b0e', '#0e0f11', '#191a1b', '#252526',
    ]],
    [185 + shift, [
      '#27292f', '#27292f', '#282a30', '#282a30', '#26282e', '#22242a', '#23252b', '#2c2e34', '#3b3d43',
      '#45474d', '#43454b', '#33353b', '#1b1d22', '#0b0c0f', '#08090b', '#141517', '#242426', '#302f2e',
    ]],
    [220 + shift, [
      '#282a30', '#27292f', '#282a30', '#282a30', '#23252b', '#1e2026', '#25272d', '#383a40', '#4b4d53',
      '#505258', '#404248', '#25272d', '#0f1014', '#07080a', '#0f1012', '#1c1d1f', '#2d2c2c', '#363532',
    ]],
    [250 + shift, [
      '#292b31', '#282a30', '#282a30', '#292b31', '#23252b', '#1e2026', '#2b2d33', '#45474d', '#57595f',
      '#505258', '#36383e', '#17191e', '#050608', '#07080a', '#161718', '#262626', '#323130', '#353432',
    ]],
    [278 + shift, [
      '#2e3036', '#2d2f35', '#2d2f35', '#2d2f35', '#292b31', '#27292f', '#393b41', '#55575d', '#5e6066',
      '#494b51', '#282a30', '#0f1014', '#07080a', '#121315', '#252525', '#33312f', '#393634', '#363331',
    ]],
    [300 + shift, [
      '#33353a', '#34363b', '#323439', '#2f3136', '#2d2f35', '#2f3137', '#414349', '#55575d', '#54565c',
      '#3c3e44', '#1f2025', '#0d0e10', '#0c0c0e', '#1a1919', '#2d2b29', '#393633', '#3e3a37', '#393634',
    ]],
    [317 + shift, [
      '#3b3d42', '#3b3d42', '#393b40', '#37393e', '#37393e', '#3b3d42', '#4d4f55', '#616369', '#5a5c62',
      '#3a3b40', '#191a1f', '#0b0c0e', '#101113', '#212020', '#343230', '#403d3a', '#423e3b', '#3d3936',
    ]],
    [334 + shift, [
      '#424347', '#404145', '#3c3d41', '#3b3c41', '#48494f', '#5c5d64', '#6b6c72', '#65666c', '#4d4e54',
      '#2c2d31', '#121317', '#0a0b0d', '#141416', '#272626', '#3a3735', '#433f3c', '#44403d', '#403c39',
    ]],
  ], [26, 10]);
}

// Across the front the crest flattens into a narrow strip below the
// corner. Feather its left end into the long, straight rim highlight.
function asFrontRim(turn: number): string {
  const end = turn + 12;
  const strip = reflectionBand('as-front-rim', 76, 326, end, [
    [turn - 17, ['#3e4045', '#3e4045', '#3e4045', '#3e4045', '#3e4045', '#3e4045', '#3e4045', '#3e4045', '#3e4045', '#414348']],
    [turn - 10, ['#414348', '#414348', '#404247', '#404247', '#404247', '#404247', '#414348', '#414348', '#404247', '#424449']],
    [turn - 6, ['#404247', '#404247', '#404247', '#3f4146', '#3e4045', '#3e4045', '#3e4045', '#393b40', '#34363b', '#35373c']],
    [turn - 4, ['#404247', '#404247', '#3f4146', '#3d3f44', '#3b3d42', '#393b40', '#37393e', '#35373c', '#383a3f', '#46484d']],
    [turn - 2, ['#383a40', '#383a40', '#393b41', '#3a3c42', '#3b3d43', '#3f4147', '#45474d', '#515359', '#64666c', '#77797f']],
    [turn - 1, ['#3b3d43', '#3e4046', '#404248', '#44464c', '#4b4d53', '#55575d', '#606268', '#6b6d73', '#73757b', '#7a7c82']],
    [turn, ['#55575d', '#5a5c62', '#5d5f65', '#606268', '#686a70', '#73757b', '#7d7f85', '#84868c', '#86888e', '#86888e']],
    [turn + 1.5, ['#85878d', '#87898f', '#87898f', '#86888e', '#86888e', '#898b91', '#8b8d93', '#8c8e94', '#8e9096', '#8c8e94']],
    [turn + 3, ['#6f7177', '#6f7177', '#6e7076', '#6b6d73', '#6b6d73', '#6d6f75', '#6d6f75', '#6a6c72', '#696b71', '#686a70']],
    [turn + 5, ['#1c1e22', '#1c1e22', '#1c1e22', '#1c1e22', '#1d1f23', '#1f2125', '#202226', '#202226', '#222428', '#25272b']],
    [turn + 6.5, ['#08090b', '#08090b', '#090a0c', '#090a0c', '#090a0c', '#0b0c0e', '#0c0d0f', '#0e0f11', '#101113', '#151618']],
    [turn + 10, ['#121315', '#121315', '#111214', '#101113', '#101113', '#101113', '#101113', '#0f1012', '#0e0f11', '#0e0f11']],
  ], [6, 3]);
  return `
    <defs>
      ${gradient('as-rim-blend', 'x', [[76, 'transparent'], [79, 'white']])}
      <mask id="as-rim-join" mask-type="alpha">
        <rect x="76" y="326" width="10" height="${end - 326}" fill="url(#as-rim-blend)"/>
      </mask>
    </defs>
    <g mask="url(#as-rim-join)">${strip}</g>`;
}

// The narrow A♯ highlight rolls left just above the front rim.
function asInnerCorner(turn: number): string {
  return reflectionBand('as-inner-corner', 86, 305, turn + 17, [
    [turn - 35, ['#393a3e', '#3b3c40', '#393a3f', '#36373c', '#343539', '#37383e', '#4b4c52', '#5f6066', '#5b5c62', '#3b3b40']],
    [turn - 26, ['#3e3f43', '#3f4044', '#3d3e42', '#393a3f', '#3b3c41', '#414248', '#55565c', '#64656b', '#5b5c62', '#393a3e']],
    [turn - 19, ['#434447', '#444548', '#414246', '#3d3e42', '#404146', '#4b4c52', '#5e5f65', '#68696f', '#5a5b61', '#36363a']],
    [turn - 13, ['#424347', '#404145', '#3c3d41', '#3b3c41', '#48494f', '#5c5d64', '#6b6c72', '#65666c', '#4d4e54', '#2c2d31']],
    [turn - 10, ['#3e3f43', '#38393e', '#38393e', '#424349', '#56575d', '#696a70', '#6c6d73', '#5a5b61', '#3e3f45', '#222327']],
    [turn - 8, ['#393b3e', '#37383c', '#404246', '#54565b', '#696b70', '#72747a', '#696b70', '#515359', '#36373c', '#1f2024']],
    [turn - 6, ['#393b40', '#4d4f54', '#606267', '#696b70', '#6f7177', '#6e7076', '#5f6167', '#46484e', '#2e3036', '#1d1e22']],
    [turn - 4, ['#5a5c62', '#6f7176', '#77797e', '#72747a', '#6f7177', '#6f7177', '#5e6066', '#3e4046', '#26282e', '#1c1d20']],
    [turn - 2, ['#7a7d84', '#717379', '#73757b', '#7d7f85', '#808288', '#717379', '#54555c', '#303137', '#1e1f23', '#1d1d1f']],
    [turn, ['#898c90', '#8e9096', '#93959b', '#8e9096', '#76787e', '#4e5056', '#323337', '#25262b', '#232428', '#1e1f21']],
    [turn + 2, ['#8f9197', '#86888e', '#72747a', '#53555b', '#36383e', '#212228', '#1d1e24', '#232429', '#27282c', '#1f2023']],
    [turn + 4, ['#3a3c40', '#2c2d32', '#222329', '#202026', '#222329', '#23242a', '#25262b', '#24252a', '#222327', '#202123']],
    [turn + 8, ['#121316', '#151619', '#1b1c20', '#202124', '#222326', '#232427', '#222326', '#222326', '#222326', '#212224']],
    [turn + 12, ['#161719', '#151618', '#131416', '#121315', '#111214', '#111214', '#121315', '#17181a', '#1b1c1e', '#1f2021']],
  ], [9, 5]);
}

// The dark groove on A♯ opens into the front face as the warm glint
// bends out toward the wall. The turn follows the moving rim.
function asRightBevel(rim: number): string {
  return reflectionBand('as-right-bevel', 96, 325, 390, [
    [rim - 27, [
      '#19191b', '#0c0c0d', '#121315', '#252423', '#383534', '#413d3b', '#423e3b', '#3e3a37',
      '#3a3734', '#393633', '#383431', '#35312f', '#34302e', '#34312d', '#34312d',
    ]],
    [rim - 12, [
      '#101114', '#09090a', '#121214', '#262524', '#3a3735', '#44403e', '#44403d', '#403c39',
      '#3e3936', '#3d3935', '#3b3733', '#383430', '#37332f', '#373430', '#373430',
    ]],
    [rim, [
      '#19191c', '#141416', '#171719', '#262625', '#383534', '#464240', '#4b4642', '#48433e',
      '#433e39', '#423d38', '#403b36', '#3c3732', '#3b3631', '#3a3530', '#39342f',
    ]],
    [rim + 8, [
      '#1e1f21', '#1b1b1c', '#171718', '#191918', '#272625', '#3a3836', '#45423f', '#433f3b',
      '#3f3a35', '#3d3833', '#39352f', '#35312c', '#35312c', '#36322e', '#36322e',
    ]],
    [rim + 16, [
      '#1b1b1b', '#1f1f20', '#1f1f1e', '#1b1b1a', '#1d1d1b', '#262523', '#373430', '#433f3c',
      '#49443f', '#433e39', '#3b3631', '#37322d', '#36312c', '#37322d', '#37322d',
    ]],
    [rim + 26, [
      '#1e1c1b', '#1e1d1c', '#201f1e', '#232321', '#252422', '#242321', '#2c2927', '#363330',
      '#423e3a', '#48443f', '#44403a', '#3d3833', '#39342f', '#39342f', '#38332e',
    ]],
    [rim + 37, [
      '#211f1d', '#22201e', '#211f1d', '#201e1c', '#211f1d', '#252321', '#282523', '#292624',
      '#302d2a', '#3b3834', '#423e39', '#413c37', '#403b36', '#3e3934', '#39342f',
    ]],
  ]);
}

// Pick up where the G♯ upper bevel ends and fade into the existing rim turn.
function gsLowerReflection(frame: number, rim: number): string {
  const shift = frame * 0.6;
  return reflectionBand('gs-lower-reflection', 14, 280, rim - 22, [
    [280 + shift, ['#070708', '#1f1e20', '#555458', '#86868b', '#94969c', '#72757b', '#3a3c42', '#1d1e23', '#27282d', '#33343a']],
    [305 + shift, ['#080809', '#302f32', '#727175', '#989aa0', '#94969c', '#6a6c72', '#383a40', '#222328', '#2d2e33', '#393a40']],
    [320 + shift, ['#0d0d0e', '#3c3b3e', '#828185', '#a4a6ad', '#95979e', '#686a70', '#3c3e44', '#2b2c31', '#36373d', '#404147']],
  ]);
}

// The upper reflection widens toward the front and drifts left across the bevel.
function gsUpperReflection(frame: number): string {
  const shift = frame * 0.5;
  const bevelShift = frame * 0.6;
  const bounds = 'x="14" y="68" width="10" height="212"';
  const layer = (id: string, colors: readonly string[], fade: readonly (readonly [number, string])[]) =>
    reflectionLayer(id, 14, bounds, colors, fade);

  return layer('gs-upper-groove', [
    '#222323', '#1b1c1c', '#131415', '#0d0e0f', '#101215',
    '#202226', '#35373d', '#3e4047', '#36383f', '#292b32',
  ], [[68, 'transparent'], [84, 'white'], [120, 'white'], [144, 'transparent']]) +
    layer('gs-upper-crest', [
      '#2b2a29', '#1c1b1a', '#0e0d0d', '#0d0d0e', '#1e2022',
      '#3e3f44', '#55565c', '#53555b', '#3a3b42', '#25272d',
    ], [[78 + shift, 'transparent'], [118 + shift, 'white'], [158, 'white'], [186, 'transparent']]) +
    layer('gs-upper-flare', [
      '#282827', '#171616', '#0d0c0d', '#202124', '#4b4c50',
      '#696a70', '#68696f', '#4d4f56', '#2c2e36', '#1c1e26',
    ], [[123 + shift, 'transparent'], [142 + shift, 'rgba(255,255,255,.35)'],
      [165 + shift, 'white'], [186, 'transparent']]) +
    layer('gs-upper-shoulder', [
      '#242322', '#141312', '#0e0e0f', '#2a2b2d', '#595c61',
      '#73767b', '#676970', '#474950', '#292b31', '#1b1d23',
    ], [[176, 'transparent'], [185, 'white'], [195 + shift, 'white'], [212, 'transparent']]) +
    layer('gs-upper-peak', [
      '#1d1b1a', '#11100f', '#131215', '#38383b', '#686b70',
      '#7a7d83', '#62646a', '#3e3f45', '#24262c', '#1c1e24',
    ], [[178 + shift, 'transparent'], [195 + shift, 'white'], [210 + shift, 'white'], [222, 'transparent']]) +
    layer('gs-upper-taper', [
      '#191817', '#121011', '#1f1e20', '#45454a', '#72747a',
      '#7b7d85', '#5c5e65', '#383941', '#22232a', '#1e1f26',
    ], [[195 + shift, 'transparent'], [211 + shift, 'white'], [222, 'transparent']]) +
    layer('gs-upper-continuation', [
      '#191817', '#121111', '#1e1d20', '#45454a', '#707279',
      '#797a81', '#5a5c63', '#373840', '#22232a', '#1e1f26',
    ], [[221, 'transparent'], [222, 'white'], [225 + shift, 'white'], [232 + shift, 'transparent']]) +
    layer('gs-upper-ridge', [
      '#131313', '#151313', '#2b2a2d', '#55555a', '#797a81',
      '#797c82', '#56595f', '#323338', '#212228', '#1e1f24',
    ], [[221, 'transparent'], [222, 'rgba(255,255,255,' + (10 - shift) / 15 + ')'],
      [227 + shift, 'white'], [237 + shift, 'white'], [246 + shift, 'transparent']]) +
    layer('gs-upper-falloff', [
      '#0b0b0b', '#171618', '#3e3d41', '#6d6d73', '#87898e',
      '#78797f', '#4a4c50', '#292a2f', '#222328', '#27282e',
    ], [[227 + shift, 'transparent'], [246 + shift * 0.8, 'white'], [256, 'transparent']]) +
    layer('gs-bevel-start', [
      '#0c0b0c', '#161517', '#3e3c40', '#6c6c71', '#85888d',
      '#77797f', '#4a4c51', '#28292e', '#212329', '#25272d',
    ], [[254, 'transparent'], [256, 'white'], [262 + bevelShift, 'white'], [277, 'transparent']]) +
    layer('gs-bevel-center', [
      '#0a090a', '#1a181a', '#48474a', '#79787d', '#8e9095',
      '#73757b', '#3c3e43', '#1b1c21', '#212127', '#2a2b30',
    ], [[254, 'transparent'], [256, `rgba(255,255,255,${(12 - bevelShift) / 17})`],
      [261 + bevelShift, 'white'], [274 + bevelShift * 0.4, 'white'], [281, 'transparent']]) +
    layer('gs-bevel-end', [
      '#070607', '#1e1c1f', '#545256', '#85858b', '#94969c',
      '#72747a', '#3a3b41', '#1c1d23', '#27282d', '#33343a',
    ], [[261 + bevelShift, 'transparent'], [279.5, `rgba(255,255,255,${(18 - bevelShift) / 18})`], [281, 'transparent']]);
}

// The reflection grows brighter and moves outward as the wall narrows toward the front.
function gsLowerWall(back: number, rim: number, capEnd: number, falloff: number): string {
  const start = back + 145;
  const end = rim - 13;
  const bounds = `x="4" y="${start}" width="11" height="${end - start}"`;
  // Carry the bright ridge and its dark outer groove through the rim turn.
  // Step inward before the cap's partially covered corner pixels.
  const foot = Math.floor(capEnd);
  const front = `M 4 ${end - 12} H 12 V ${rim + 65} H 6
    V ${Math.min(rim + 65, foot - 10)} H 5 V ${foot - 13} H 4 Z`;
  return `
    <defs>
      <linearGradient id="gs-lower-wall" gradientUnits="userSpaceOnUse"
        x1="4" y1="${rim - 100}" x2="15" y2="${rim - 99.83}">
        <stop stop-color="#080707"/>
        <stop offset=".25" stop-color="#000000"/>
        <stop offset=".34" stop-color="#0e0d0c"/>
        <stop offset=".51" stop-color="#494745"/>
        <stop offset=".61" stop-color="#595955"/>
        <stop offset=".7" stop-color="#4c4d4a"/>
        <stop offset=".78" stop-color="#3e403f"/>
        <stop offset=".9" stop-color="#1b1b1b"/>
        <stop offset="1" stop-color="#080809"/>
      </linearGradient>
      ${gradient('gs-lower-shade', 'y', [[start, 'rgba(0, 0, 0, .4)'],
        [rim - 140, 'rgba(0, 0, 0, .28)'], [rim - 105, 'rgba(0, 0, 0, .26)'], [rim - 37, 'transparent']])}
      ${gradient('gs-lower-fade', 'y', [[start, 'transparent'], [start + 14, 'white'],
        [end - 12, 'white'], [end, 'transparent']])}
      <mask id="gs-lower-mask" mask-type="alpha" maskUnits="userSpaceOnUse" ${bounds}>
        <rect ${bounds} fill="url(#gs-lower-fade)"/>
      </mask>
      ${gradient('gs-front-wall', 'x', [
        [4.5, '#000000'], [5.5, '#060505'], [6.5, '#1b1a18'], [7.5, '#34332f'],
        [8.5, '#4a4844'], [9.5, '#514f4c'], [10.5, '#484643'], [11.5, '#3a3835'],
      ])}
      ${gradient('gs-front-crest', 'x', [
        [4.5, '#010100'], [5.5, '#080706'], [6.5, '#161512'], [7.5, '#32312e'],
        [8.5, '#514f4c'], [9.5, '#605f5c'], [10.5, '#595957'], [11.5, '#424240'],
      ])}
      ${gradient('gs-front-crest-fade', 'y', [[end - 12, 'rgba(255, 255, 255, .6)'], [rim - 9, 'white'],
        [rim - 5, 'white'], [rim + 15, 'transparent']])}
      <mask id="gs-front-crest-mask" mask-type="alpha">
        <path d="${front}" fill="url(#gs-front-crest-fade)"/>
      </mask>
      ${gradient('gs-front-wall-shade', 'y', [[falloff - 20, 'transparent'],
        [falloff - 10, 'rgba(0, 0, 0, .2)'], [falloff - 7, 'rgba(0, 0, 0, .32)'],
        [falloff - 3, 'rgba(0, 0, 0, .6)'], [falloff, 'rgba(0, 0, 0, .72)']])}
    </defs>
    <g mask="url(#gs-lower-mask)">
      <rect ${bounds} fill="url(#gs-lower-wall)"/>
      <rect ${bounds} fill="url(#gs-lower-shade)"/>
    </g>
    <path d="${front}" fill="url(#gs-front-wall)"/>
    <path d="${front}" fill="url(#gs-front-crest)" mask="url(#gs-front-crest-mask)"/>
    <path d="${front}" fill="url(#gs-lower-wall)" mask="url(#gs-lower-mask)"/>
    <path d="${front}" fill="url(#gs-front-wall-shade)"/>`;
}

// The inner highlight stays slightly inboard of the shared stroke until the front turn.
function gsInnerRim(rim: number): string {
  const bounds = `x="15" y="${rim - 194}" width="9" height="186"`;
  return `
    <defs>
      <linearGradient id="gs-inner-rim" gradientUnits="userSpaceOnUse"
        x1="14" y1="${rim - 80}" x2="24" y2="${rim - 79.87}">
        <stop stop-color="#121114"/>
        <stop offset=".14" stop-color="#1b191e"/>
        <stop offset=".25" stop-color="#605f65"/>
        <stop offset=".35" stop-color="#9b9ba1"/>
        <stop offset=".43" stop-color="#b3b5bc"/>
        <stop offset=".48" stop-color="#adafb6"/>
        <stop offset=".55" stop-color="#8f9299"/>
        <stop offset=".65" stop-color="#484b52"/>
        <stop offset=".75" stop-color="#26252d"/>
        <stop offset=".87" stop-color="#303039"/>
        <stop offset="1" stop-color="#42434a"/>
      </linearGradient>
      <radialGradient id="gs-inner-glint" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1"
        gradientTransform="translate(19.8 ${rim - 11}) rotate(-14) scale(3.9 10)">
        <stop stop-color="#d8d9de"/>
        <stop offset=".45" stop-color="#d8d9de" stop-opacity=".68"/>
        <stop offset="1" stop-color="#d8d9de" stop-opacity="0"/>
      </radialGradient>
      ${gradient('gs-inner-shade', 'y', [[rim - 194, 'rgba(0, 0, 0, .39)'],
        [rim - 140, 'rgba(0, 0, 0, .3)'], [rim - 70, 'rgba(0, 0, 0, .15)'], [rim - 20, 'transparent']])}
      ${gradient('gs-inner-fade', 'y', [[rim - 194, 'transparent'], [rim - 178, 'white'],
        [rim - 14, 'white'], [rim - 8, 'transparent']])}
      <mask id="gs-inner-mask" mask-type="alpha" maskUnits="userSpaceOnUse" ${bounds}>
        <rect ${bounds} fill="url(#gs-inner-fade)"/>
      </mask>
    </defs>
    <g mask="url(#gs-inner-mask)">
      <rect ${bounds} fill="url(#gs-inner-rim)"/>
      <rect ${bounds} fill="url(#gs-inner-shade)"/>
      <rect ${bounds} fill="url(#gs-inner-glint)"/>
    </g>`;
}

// The front highlight and both turns advance slightly ahead of the rim during a press.
function gsFrontRim(rim: number, frame: number, capEnd: number): string {
  const advance = frame * (0.25 - 0.01 * frame);
  const front = advance + 0.06 - 0.005 * frame;
  const bounds = 'x="15" y="-20" width="22" height="24"';
  const bend = 'x="76" y="-14" width="10" height="16"';
  // The diagonal shadow below the glint trails the highlight as the cap descends.
  const bevel = 'x="86" y="2" width="6" height="6"';
  // The bevel shadow curves onto the face, dipping furthest at half travel.
  const shadowY = 15.5 + frame * (20 - frame) * 0.01;
  // The groove turns outward and shortens relative to the rim as the cap sinks.
  const seamY = shadowY + 6 - frame * 0.075;
  const seamGlowY = 48 - frame * frame * 0.01;
  // The lower shadow rises faster relative to the rim near full travel.
  const seamShadowY = 69.85 - frame * (0.06 + frame * 0.0116);
  // Stop before the rounded cap edge so its partial coverage stays intact.
  const seamShadowHeight = Math.min(12, Math.floor(capEnd) - 1 - rim - 62);
  // Follow the last opaque rows as the bevel rounds away from the seam.
  const bevelEnd = Math.floor(capEnd) - rim;
  // The warm reflection above the rim dims slightly as the cap sinks.
  const dim = Math.round(frame / 10);
  const bevelTint = (level: number) => `rgb(${level + 3 - dim}, ${level - dim}, ${level - 3 - dim})`;
  const taper = 'x="104" y="32" width="6" height="6"';
  const shoulder = 'x="104" y="44" width="6" height="6"';
  const crest = 'x="104" y="50" width="6" height="6"';
  const reflection = 'x="104" y="56" width="6" height="6"';
  const seamFootY = 26 + frame * (10 - frame) * 0.01;
  const glint = 'x="86" y="-10" width="6" height="6"';
  // Carry the dark groove past the glint as it softens into the front bevel.
  const seam = 'x="92" y="-10" width="6" height="12"';
  return `
    <g transform="translate(0 ${rim})">
      <defs>
        ${leftRimArc(34.5, -18.55 + advance)}
        <radialGradient id="gs-arc-reflection" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1"
          gradientTransform="translate(21.2 ${-5.8 + advance}) rotate(47) scale(7.7 3.3)">
          <stop stop-color="#b9b7bb" stop-opacity=".84"/>
          <stop offset=".48" stop-color="#b9b7bb" stop-opacity=".53"/>
          <stop offset="1" stop-color="#b9b7bb" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="gs-arc-base" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1"
          gradientTransform="translate(19 ${0.5 + advance}) scale(6.5 5)">
          <stop stop-color="#3e4148"/>
          <stop offset="1" stop-color="#3e4148" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="gs-arc-fade" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1"
          gradientTransform="translate(23 -8) scale(14 12)">
          <stop offset=".78" stop-color="white"/>
          <stop offset="1" stop-color="white" stop-opacity="0"/>
        </radialGradient>
        <mask id="gs-arc-mask" mask-type="alpha" maskUnits="userSpaceOnUse" ${bounds}>
          <rect ${bounds} fill="url(#gs-arc-fade)"/>
        </mask>
        <radialGradient id="gs-right-arc" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1"
          gradientTransform="translate(76 ${front - 15.5}) scale(21.5 17)">
          <stop offset=".38" stop-color="#424348"/>
          <stop offset=".47" stop-color="#36373c"/>
          <stop offset=".54" stop-color="#393a3f"/>
          <stop offset=".59" stop-color="#4f5056"/>
          <stop offset=".65" stop-color="#6e6f74"/>
          <stop offset=".71" stop-color="#8b8c91"/>
          <stop offset=".76" stop-color="#8f9094"/>
          <stop offset=".83" stop-color="#626367"/>
          <stop offset=".89" stop-color="#393b3f"/>
          <stop offset="1" stop-color="#242528" stop-opacity="0"/>
        </radialGradient>
        ${gradient('gs-bend-base', 'x', [[76, '#0b0c0d'], [86, '#2d2e31']])}
        ${gradient('gs-bend-light', 'y', [[front - 14, '#424347'], [front - 11.6, '#35363b'],
          [front - 9, '#5e6065'], [front - 7.5, '#77797e'], [front - 5.5, '#797b80'],
          [front - 4.5, '#838489'], [front - 3.35, '#a5a6ab'], [front - 2.5, '#949599'],
          [front - 1.5, '#595a5e'], [front - 0.5, '#292a2d']])}
        ${gradient('gs-bend-fade', 'x', [[82, 'transparent'], [85.5, 'white']])}
        <mask id="gs-bend-mask" mask-type="alpha" maskUnits="userSpaceOnUse" ${bend}>
          <rect ${bend} fill="url(#gs-bend-fade)"/>
        </mask>
        <linearGradient id="gs-glint-wall" gradientUnits="userSpaceOnUse"
          x1="85" y1="${front - 8}" x2="92.1" y2="${front - 6.15}">
          <stop stop-color="#303136"/>
          <stop offset=".17" stop-color="#717277"/>
          <stop offset=".3" stop-color="#75767b"/>
          <stop offset=".7" stop-color="#717277"/>
          <stop offset=".77" stop-color="#595a5f"/>
          <stop offset=".86" stop-color="#58595e"/>
          <stop offset="1" stop-color="#242528"/>
        </linearGradient>
        <radialGradient id="gs-bend-glint" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1"
          gradientTransform="translate(88.15 ${front - 4.95}) rotate(-48) scale(4.25 2.12)">
          <stop stop-color="#a4a5a9"/>
          <stop offset=".5" stop-color="#a4a5a9" stop-opacity=".56"/>
          <stop offset=".8" stop-color="#a4a5a9" stop-opacity=".1"/>
          <stop offset="1" stop-color="#a4a5a9" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="gs-glint-return" gradientUnits="userSpaceOnUse"
          cx="84.75" cy="${front - 7.75}" r="12">
          <stop offset=".24" stop-color="#88888c"/>
          <stop offset=".375" stop-color="#9f9fa3"/>
          <stop offset=".42" stop-color="#95969a"/>
          <stop offset=".54" stop-color="#505054"/>
          <stop offset=".6" stop-color="#303135"/>
          <stop offset=".65" stop-color="#26272b"/>
          <stop offset=".71" stop-color="#28292d"/>
          <stop offset=".83" stop-color="#303135"/>
          <stop offset="1" stop-color="#2d2e32"/>
        </radialGradient>
        <linearGradient id="gs-glint-bevel" gradientUnits="userSpaceOnUse"
          gradientTransform="translate(86.5 ${advance - frame * 0.03}) skewY(37)"
          x1="0" y1="-2.5" x2="0" y2="7.5">
          <stop stop-color="#2e2f32"/>
          <stop offset=".38" stop-color="#313235"/>
          <stop offset=".5" stop-color="#2c2d30"/>
          <stop offset=".6" stop-color="#242528"/>
          <stop offset=".7" stop-color="#17181a"/>
          <stop offset=".81" stop-color="#101111"/>
          <stop offset="1" stop-color="#181918"/>
        </linearGradient>
        ${gradient('gs-bevel-shade', 'y', [[2.5, 'rgba(17, 17, 17, 0)'], [7.5, 'rgba(17, 17, 17, .24)']])}
        <radialGradient id="gs-bevel-return" gradientUnits="userSpaceOnUse" cx="83" cy="${shadowY}" r="12">
          <stop offset=".4" stop-color="#191718"/>
          <stop offset=".56" stop-color="#191918"/>
          <stop offset=".68" stop-color="#161615"/>
          <stop offset=".74" stop-color="#131312"/>
          <stop offset=".81" stop-color="#151615"/>
          <stop offset=".87" stop-color="#18191a"/>
          <stop offset="1" stop-color="#252628"/>
        </radialGradient>
        <linearGradient id="gs-bevel-tail" gradientUnits="userSpaceOnUse"
          x1="90.4" y1="${shadowY}" x2="92.4" y2="${shadowY - 0.5}">
          <stop stop-color="#181716"/>
          <stop offset="1" stop-color="#141312"/>
        </linearGradient>
        <linearGradient id="gs-seam-return" gradientUnits="userSpaceOnUse"
          x1="93" y1="${shadowY + 1.5}" x2="97.5" y2="${shadowY}">
          <stop stop-color="#141312"/>
          <stop offset=".14" stop-color="#151414"/>
          <stop offset=".34" stop-color="#1b1b1a"/>
          <stop offset=".7" stop-color="#232323"/>
          <stop offset="1" stop-color="#1c1b1c"/>
        </linearGradient>
        <radialGradient id="gs-seam-tail" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" fx=".32"
          gradientTransform="matrix(5.2 0 2.5 10 92.3 ${seamY})">
          <stop stop-color="#141311"/>
          <stop offset=".18" stop-color="#151412"/>
          <stop offset=".40" stop-color="#181715"/>
          <stop offset=".55" stop-color="#1b1a18"/>
          <stop offset=".72" stop-color="#212120"/>
          <stop offset="1" stop-color="#252524"/>
        </radialGradient>
        <radialGradient id="gs-seam-foot" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" fx=".32"
          gradientTransform="matrix(3.2 0 3.6 7 94.3 ${seamFootY})">
          <stop stop-color="#181715"/>
          <stop offset=".32" stop-color="#1a1917"/>
          <stop offset=".62" stop-color="#1e1c19"/>
          <stop offset=".9" stop-color="#211f1c"/>
          <stop offset="1" stop-color="#22201d"/>
        </radialGradient>
        <radialGradient id="gs-seam-reflection" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1"
          gradientTransform="matrix(4 0 1.8 8 95.8 ${seamFootY + 12})">
          <stop stop-color="#272520"/>
          <stop offset=".4" stop-color="#26231f"/>
          <stop offset=".72" stop-color="#24211e"/>
          <stop offset="1" stop-color="#211e1b"/>
        </radialGradient>
        <linearGradient id="gs-seam-flare" gradientUnits="userSpaceOnUse"
          x1="93" y1="${seamFootY + 12}" x2="97.4" y2="${seamFootY + 10.5}">
          <stop stop-color="#25231f"/>
          <stop offset=".58" stop-color="#272521"/>
          <stop offset="1" stop-color="#25231f"/>
        </linearGradient>
        <radialGradient id="gs-seam-glow" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1"
          gradientTransform="matrix(6 0 -2 6 97 ${seamGlowY})">
          <stop stop-color="#292521"/>
          <stop offset=".38" stop-color="#282421"/>
          <stop offset=".7" stop-color="#272420"/>
          <stop offset="1" stop-color="#25221f"/>
        </radialGradient>
        ${gradient('gs-seam-shade', 'y', [
          [seamGlowY + 3.5, '#282420'], [seamGlowY + 6.3, '#26231f'],
          [seamGlowY + 8.5, '#24211d'], [seamGlowY + 11.5, '#26221e'],
        ])}
        ${gradient('gs-seam-band', 'y', [
          [seamGlowY + 9.5, '#25211d'], [seamGlowY + 12.5, '#27231f'],
          [seamGlowY + 14, '#27231f'], [seamGlowY + 15.5, '#25211d'],
          [seamGlowY + 17.5, '#26221e'],
        ])}
        ${gradient('gs-seam-shadow', 'y', [
          [seamShadowY - 7.5, '#26221e'], [seamShadowY - 5.5, '#25211d'],
          [seamShadowY - 3.5, '#25211d'], [seamShadowY - 2, '#26221e'],
          [seamShadowY - 1.4, '#25221e'], [seamShadowY - 0.5, '#201d19'],
          [seamShadowY + 0.5, '#161410'], [seamShadowY + 1.5, '#0f0e0b'],
          [seamShadowY + 2.5, '#0c0c09'], [seamShadowY + 3.5, '#0c0c09'],
          [seamShadowY + 5.5, '#040504'], [seamShadowY + 7, '#000000'],
        ])}
        ${gradient('gs-bevel-haze-reflection', 'x', [
          [104.5, '#2d2c2b'], [105.5, '#292827'],
          [107.5, '#272625'], [108.5, '#262524'],
        ])}
        ${gradient('gs-bevel-mist-reflection', 'x', [
          [104.5, '#2f2d2c'], [105.5, '#2a2928'],
          [107.5, '#282727'], [108.5, '#272726'],
        ])}
        ${gradient('gs-bevel-cap-reflection', 'x', [
          [104.5, '#2f2e2c'], [105.5, '#2b2a28'],
          [107.5, '#292828'], [108.5, '#272726'],
        ])}
        ${gradient('gs-bevel-smoke-reflection', 'x', [
          [104.5, '#302f2d'], [105.5, '#2c2b29'],
          [107.5, '#2a2928'], [108.5, '#282827'],
        ])}
        ${gradient('gs-bevel-pearl-reflection', 'x', [
          [104.5, '#312f2d'], [105.5, frame < 15 ? '#2d2c2a' : '#2c2b29'],
          [107.5, frame < 15 ? '#2c2c2a' : '#2b2b29'], [108.5, frame < 15 ? '#2a2a28' : '#292927'],
        ])}
        ${gradient('gs-bevel-ash-reflection', 'x', [
          [104.5, '#302e2c'], [105.5, frame < 15 ? '#2d2b29' : '#2c2a28'],
          [107.5, frame < 15 ? '#2b2a29' : '#2a2928'], [108.5, frame < 15 ? '#292928' : '#282827'],
        ])}
        ${gradient('gs-bevel-slate-reflection', 'x', [
          [104.5, '#312f2d'], [105.5, frame < 15 ? '#2d2c2a' : '#2c2b2a'],
          [107.5, frame < 15 ? '#2c2b2a' : '#2b2a29'], [108.5, frame < 10 ? '#292928' : '#282827'],
        ])}
        ${gradient('gs-bevel-dim-reflection', 'x', [
          [104.5, '#32312e'], [105.5, '#2e2d2b'],
          [107.5, frame < 15 ? '#2b2b2a' : '#2a2a29'], [109.5, frame < 15 ? '#282827' : '#272726'],
        ])}
        ${gradient('gs-bevel-muted-reflection', 'x', [
          [104.5, frame < 15 ? '#33312f' : '#32302e'], [105.5, frame < 15 ? '#2f2d2c' : '#2e2c2b'],
          [107.5, frame < 15 ? '#2d2c2b' : '#2c2b2a'], [109.5, frame < 15 ? '#2a2928' : '#292827'],
        ])}
        ${gradient('gs-bevel-faint-reflection', 'x', [
          [104.5, frame < 15 ? '#33302e' : '#322f2d'], [105.5, frame < 15 ? '#302d2c' : '#2f2c2b'],
          [107.5, frame < 15 ? '#2d2c2b' : '#2c2b2a'], [109.5, frame < 15 ? '#292928' : '#282827'],
        ])}
        ${gradient('gs-bevel-soft-reflection', 'x', [
          [104.5, frame < 15 ? '#33302f' : '#322f2e'], [105.5, frame < 15 ? '#302e2d' : '#2f2d2c'],
          [107.5, frame < 15 ? '#2e2d2c' : '#2d2c2b'], [109.5, frame < 15 ? '#2b2b29' : '#2a2a28'],
        ])}
        ${gradient('gs-bevel-high-reflection', 'x', [
          [104.5, frame < 15 ? '#312f2d' : '#302e2c'], [105.5, frame < 15 ? '#2f2e2c' : '#2e2d2b'],
          [107.5, frame < 15 ? '#2e2d2c' : '#2d2c2b'], [109.5, frame < 15 ? '#2a2b29' : '#292a28'],
        ])}
        ${gradient('gs-bevel-upper-haze', 'x', [
          [104.5, frame < 15 ? '#32302e' : '#312f2d'], [105.5, frame < 15 ? '#302e2d' : '#2f2d2c'],
          [107.5, frame < 15 ? '#2e2d2c' : '#2d2c2b'], [109.5, frame < 15 ? '#2c2c2a' : '#2b2b29'],
        ])}
        ${gradient('gs-bevel-cool-sheen', 'x', [
          [104.5, '#32302e'], [105.5, frame < 15 ? '#302f2d' : '#2f2e2c'],
          [107.5, frame < 15 ? '#2f2e2d' : '#2e2d2c'], [109.5, frame < 15 ? '#2c2c2a' : '#2b2b29'],
        ])}
        ${gradient('gs-bevel-upper-sheen', 'x', [
          [104.5, '#32302e'], [106.5, '#302e2c'], [109.5, '#2d2b2a'],
        ])}
        ${gradient('gs-bevel-upper-glow', 'x', [
          [104.5, '#32302e'], [107, '#312f2d'], [109.5, '#2d2b29'],
        ])}
        ${gradient('gs-bevel-upper-reflection', 'x', [
          [104.5, '#33312e'], [106.5, '#312e2d'], [109.5, '#2f2d2b'],
        ])}
        ${gradient('gs-bevel-reflection', 'x', [
          [104.5, '#34312f'], [107.5, '#32302e'], [109.5, '#2f2d2b'],
        ])}
        ${gradient('gs-bevel-highlight', 'x', [
          [104.5, '#35322f'], [106.5, '#33312f'], [109.5, '#2f2d2b'],
        ])}
        ${gradient('gs-bevel-sheen', 'x', [
          [104.5, '#34322f'], [107.5, '#32302e'], [109.5, '#302e2c'],
        ])}
        ${gradient('gs-bevel-fade', 'x', [
          [104.5, '#33312e'], [107.5, '#312f2d'], [109.5, '#2e2c2b'],
        ])}
        ${gradient('gs-upper-bevel', 'x', [
          [104.5, bevelTint(51)], [107.5, bevelTint(49)], [109.5, bevelTint(46)],
        ])}
        ${gradient('gs-above-rim', 'x', [
          [104.5, bevelTint(53)], [107.5, bevelTint(50)], [109.5, bevelTint(46)],
        ])}
        <linearGradient id="gs-rim-crossing" gradientUnits="userSpaceOnUse"
          x1="104.9" y1="-1.5" x2="109.3" y2="-0.6">
          <stop stop-color="#383431"/>
          <stop offset=".55" stop-color="#33302d"/>
          <stop offset=".83" stop-color="#302d2a"/>
          <stop offset="1" stop-color="#2e2c29"/>
        </linearGradient>
        ${gradient('gs-outer-rim', 'x', [
          [104.5, '#36322f'], [107.5, '#332f2c'], [108.5, '#302c2a'], [109.5, '#2e2b28'],
        ])}
        <linearGradient id="gs-outer-slope" gradientUnits="userSpaceOnUse"
          x1="105.6" y1="10" x2="109.9" y2="8.6">
          <stop stop-color="#383430"/>
          <stop offset=".45" stop-color="#33302c"/>
          <stop offset="1" stop-color="#2f2c29"/>
        </linearGradient>
        ${gradient('gs-outer-turn', 'x', [
          [104.5, '#3a3632'], [105.5, '#363330'], [107.5, '#35312e'], [109.5, '#302e2b'],
        ])}
        ${gradient('gs-outer-lip', 'x', [
          [104.5, '#3c3734'], [105.5, '#383532'], [106.5, '#36322f'], [109.5, '#312e2b'],
        ])}
        ${gradient('gs-outer-ridge', 'x', [
          [104.5, '#3f3b38'], [105.5, '#3e3a37'], [107.5, '#393532'], [109.5, '#32302d'],
        ])}
        ${gradient('gs-outer-taper', 'x', [
          [104.5, '#3f3a37'], [105.5, '#3f3b38'], [106.5, '#3c3835'],
          [107.5, '#3a3633'], [108.5, '#363330'], [109.5, '#34312e'],
        ])}
        ${gradient('gs-taper-light', 'x', [
          [104.5, '#3d3936'], [105.5, '#3d3936'], [106.5, '#3f3c38'],
          [107.5, '#3f3b38'], [108.5, '#393632'], [109.5, '#34312e'],
        ])}
        ${gradient('gs-taper-fade', 'y', [
          [seamFootY + 7.5, 'transparent'], [seamFootY + 12, 'white'],
        ])}
        <mask id="gs-taper-mask" mask-type="alpha" maskUnits="userSpaceOnUse" ${taper}>
          <rect ${taper} fill="url(#gs-taper-fade)"/>
        </mask>
        ${gradient('gs-outer-highlight', 'x', [
          [104.5, '#3e3a36'], [106.5, '#3f3b37'], [107.5, '#3f3b37'],
          [108.5, '#3c3935'], [109.5, '#383532'],
        ])}
        ${gradient('gs-outer-shoulder', 'x', [
          [104.5, '#3d3935'], [105.5, '#403c38'], [106.5, '#403c38'],
          [107.5, '#3f3b38'], [108.5, '#3c3936'], [109.5, '#373532'],
        ])}
        ${gradient('gs-shoulder-shadow', 'x', [
          [104.5, '#302a26'], [105.5, '#36302b'], [106.5, '#3b3530'],
          [107.5, '#3c3732'], [108.5, '#3a3531'], [109.5, '#34312e'],
        ])}
        ${gradient('gs-shoulder-fade', 'y', [
          [seamGlowY - 2, 'transparent'], [seamGlowY, 'rgba(255, 255, 255, .18)'],
          [seamGlowY + 5.5, 'white'],
        ])}
        <mask id="gs-shoulder-mask" mask-type="alpha" maskUnits="userSpaceOnUse" ${shoulder}>
          <rect ${shoulder} fill="url(#gs-shoulder-fade)"/>
        </mask>
        ${gradient('gs-outer-crest', 'x', [
          [104.5, '#36312d'], [105.5, '#3b3632'], [107.5, '#3f3a36'],
          [108.5, '#3c3934'], [109.5, '#373430'],
        ])}
        ${gradient('gs-crest-shadow', 'x', [
          [104.5, '#221e1a'], [106.5, '#2a2622'], [108.5, '#312e2a'], [109.5, '#302d29'],
        ])}
        ${gradient('gs-crest-fade', 'y', [
          [seamShadowY - 19, 'transparent'], [seamShadowY - 16, 'rgba(255, 255, 255, .22)'],
          [seamShadowY - 11.5, 'rgba(255, 255, 255, .76)'], [seamShadowY - 8, 'white'],
        ])}
        <mask id="gs-crest-mask" mask-type="alpha" maskUnits="userSpaceOnUse" ${crest}>
          <rect ${crest} fill="url(#gs-crest-fade)"/>
        </mask>
        ${gradient('gs-outer-reflection', 'x', [
          [104.5, '#282521'], [107.5, '#34312c'], [108.5, '#35322d'], [109.5, '#33302b'],
        ])}
        ${gradient('gs-outer-falloff', 'y', [
          [seamShadowY - 13.5, 'rgba(32, 29, 25, 0)'],
          [seamShadowY - 9, 'rgba(32, 29, 25, .18)'],
          [seamShadowY - 6, 'rgba(32, 29, 25, .55)'],
          [seamShadowY - 3, '#201d19'],
        ])}
        <linearGradient id="gs-outer-bevel" gradientUnits="userSpaceOnUse"
          x1="105" y1="${seamShadowY - 5}" x2="109" y2="${seamShadowY + 3}">
          <stop stop-color="#24211d"/>
          <stop offset=".25" stop-color="#25221e"/>
          <stop offset=".5" stop-color="#15120e"/>
          <stop offset=".8" stop-color="#080805"/>
          <stop offset="1" stop-color="#000000"/>
        </linearGradient>
        ${gradient('gs-bend-seam', 'x', [[92.5, '#3b3b40'], [93.5, '#1e1e22'],
          [95.5, '#111114'], [96.5, '#0d0c0d'], [97.5, '#1a1818']])}
        ${gradient('gs-seam-tip', 'x', [[92.5, '#28282e'], [93.5, '#252529'],
          [94.5, '#202124'], [96.5, '#101012'], [97.5, '#191819']])}
        ${gradient('gs-seam-fade', 'y', [[front - 10.5, 'transparent'], [front - 4.5, 'white']])}
        <mask id="gs-seam-mask" mask-type="alpha" maskUnits="userSpaceOnUse" ${seam}>
          <rect ${seam} fill="url(#gs-seam-fade)"/>
        </mask>
        ${gradient('gs-seam-bevel', 'x', [[92.5, '#2e2f32'], [93.5, '#2c2e31'],
          [94.5, '#24272a'], [95.5, '#191b1d'], [96.5, '#111314'], [97.5, '#1c1b1b']])}
        ${gradient('gs-seam-blend', 'y', [[front - 4.5, 'transparent'],
          [front - 3.5, 'rgba(255, 255, 255, .8)'], [front - 1, 'white']])}
        <mask id="gs-seam-blend-mask" mask-type="alpha" maskUnits="userSpaceOnUse" ${seam}>
          <rect ${seam} fill="url(#gs-seam-blend)"/>
        </mask>
      </defs>
      <g mask="url(#gs-arc-mask)">
        <rect ${bounds} fill="url(#rim-left-arc)"/>
        <rect ${bounds} fill="url(#gs-arc-reflection)"/>
        <rect ${bounds} fill="url(#gs-arc-base)"/>
      </g>
      ${frontRimStrip(front, false)}
      <rect ${bend} fill="url(#gs-bend-base)"/>
      <rect ${bend} fill="url(#gs-right-arc)"/>
      <rect ${bend} fill="url(#gs-bend-light)" mask="url(#gs-bend-mask)"/>
      <rect ${glint} fill="url(#gs-glint-wall)"/>
      <rect ${glint} fill="url(#gs-bend-glint)"/>
      <rect x="86" y="-4" width="6" height="6" fill="url(#gs-glint-return)"/>
      <rect ${bevel} fill="url(#gs-glint-bevel)"/>
      <rect ${bevel} fill="url(#gs-bevel-shade)"/>
      <rect x="86" y="8" width="6" height="6" fill="url(#gs-bevel-return)"/>
      <rect x="86" y="14" width="6" height="6" fill="url(#gs-bevel-tail)"/>
      <rect x="92" y="14" width="6" height="6" fill="url(#gs-seam-return)"/>
      <rect x="92" y="20" width="6" height="6" fill="url(#gs-seam-tail)"/>
      <rect x="92" y="26" width="6" height="6" fill="url(#gs-seam-foot)"/>
      <rect x="92" y="32" width="6" height="6" fill="url(#gs-seam-reflection)"/>
      <rect x="92" y="38" width="6" height="6" fill="url(#gs-seam-flare)"/>
      <rect x="92" y="44" width="6" height="6" fill="url(#gs-seam-glow)"/>
      <rect x="92" y="50" width="6" height="6" fill="url(#gs-seam-shade)"/>
      <rect x="92" y="56" width="4" height="6" fill="url(#gs-seam-band)"/>
      <rect x="96" y="56" width="2" height="6" fill="#25211d"/>
      <rect x="92" y="62" width="6" height="${seamShadowHeight}" fill="url(#gs-seam-shadow)"/>
      <rect x="104" y="-184" width="5" height="6" fill="url(#gs-bevel-haze-reflection)"/>
      <rect x="104" y="-178" width="5" height="12" fill="url(#gs-bevel-mist-reflection)"/>
      <rect x="104" y="-166" width="5" height="6" fill="url(#gs-bevel-cap-reflection)"/>
      <rect x="104" y="-160" width="5" height="6" fill="url(#gs-bevel-smoke-reflection)"/>
      <rect x="104" y="-154" width="5" height="6" fill="url(#gs-bevel-pearl-reflection)"/>
      <rect x="104" y="-148" width="5" height="6" fill="url(#gs-bevel-ash-reflection)"/>
      <rect x="104" y="-142" width="5" height="6" fill="url(#gs-bevel-slate-reflection)"/>
      <rect x="104" y="-136" width="6" height="6" fill="url(#gs-bevel-dim-reflection)"/>
      <rect x="104" y="-130" width="6" height="6" fill="url(#gs-bevel-muted-reflection)"/>
      <rect x="104" y="-124" width="6" height="6" fill="url(#gs-bevel-faint-reflection)"/>
      <rect x="104" y="-118" width="6" height="6" fill="url(#gs-bevel-soft-reflection)"/>
      <rect x="104" y="-112" width="6" height="6" fill="url(#gs-bevel-high-reflection)"/>
      <rect x="104" y="-106" width="6" height="6" fill="url(#gs-bevel-upper-haze)"/>
      <rect x="104" y="-100" width="6" height="18" fill="url(#gs-bevel-upper-sheen)"/>
      <rect x="104" y="-100" width="6" height="6" fill="url(#gs-bevel-cool-sheen)"/>
      <rect x="104" y="-82" width="6" height="6" fill="url(#gs-bevel-upper-glow)"/>
      <rect x="104" y="-76" width="6" height="6" fill="url(#gs-bevel-upper-reflection)"/>
      <rect x="104" y="-70" width="6" height="6" fill="url(#gs-bevel-reflection)"/>
      <rect x="104" y="-64" width="6" height="6" fill="url(#gs-bevel-highlight)"/>
      <rect x="104" y="-58" width="6" height="6" fill="url(#gs-bevel-sheen)"/>
      <rect x="104" y="-52" width="6" height="6" fill="url(#gs-bevel-fade)"/>
      <rect x="104" y="-46" width="6" height="24" fill="url(#gs-upper-bevel)"/>
      <rect x="104" y="-22" width="6" height="18" fill="url(#gs-above-rim)"/>
      <rect x="104" y="-4" width="6" height="6" fill="url(#gs-rim-crossing)"/>
      <rect x="104" y="2" width="6" height="6" fill="url(#gs-outer-rim)"/>
      <rect x="104" y="8" width="6" height="6" fill="url(#gs-outer-slope)"/>
      <rect x="104" y="14" width="6" height="6" fill="url(#gs-outer-turn)"/>
      <rect x="104" y="20" width="6" height="6" fill="url(#gs-outer-lip)"/>
      <rect x="104" y="26" width="6" height="6" fill="url(#gs-outer-ridge)"/>
      <rect ${taper} fill="url(#gs-outer-taper)"/>
      <rect ${taper} fill="url(#gs-taper-light)" mask="url(#gs-taper-mask)"/>
      <rect x="104" y="38" width="6" height="6" fill="url(#gs-outer-highlight)"/>
      <rect ${shoulder} fill="url(#gs-outer-shoulder)"/>
      <rect ${shoulder} fill="url(#gs-shoulder-shadow)" mask="url(#gs-shoulder-mask)"/>
      <rect ${crest} fill="url(#gs-outer-crest)"/>
      <rect ${crest} fill="url(#gs-crest-shadow)" mask="url(#gs-crest-mask)"/>
      <rect ${reflection} fill="url(#gs-outer-reflection)"/>
      <rect ${reflection} fill="url(#gs-outer-falloff)"/>
      <path d="M 104 62 H 110 V ${bevelEnd - 10} H 109 V ${bevelEnd - 8}
        H 108 V 68 H 104 Z" fill="url(#gs-outer-bevel)"/>
      <path d="M 98 68 H 108 V ${Math.max(68, bevelEnd - 6)} H 107 V ${bevelEnd - 5}
        H 106 V ${bevelEnd - 4} H 105 V ${bevelEnd - 3} H 103 V ${bevelEnd - 2}
        H 101 V ${Math.min(74, bevelEnd - 1)} H 98 Z" fill="url(#gs-seam-shadow)"/>
      <rect ${seam} fill="url(#gs-bend-seam)"/>
      <rect ${seam} fill="url(#gs-seam-tip)" mask="url(#gs-seam-mask)"/>
      <rect ${seam} fill="url(#gs-seam-bevel)" mask="url(#gs-seam-blend-mask)"/>
    </g>`;
}

// The slope ends above the outline. Carry its shadow over the exposed edge
// so the side-wall glint doesn't form a horizontal ledge as the cap sinks.
function blackFrontEdge(capEnd: number, shadow: number, isGs4: boolean, center: number): string {
  const bottom = Math.floor(capEnd);
  const edge = !isGs4
    ? `M 10 ${bottom - 12} H 103 V ${bottom - 4} H 101 V ${bottom - 2} H 98 V ${bottom - 1} H 94
      V ${bottom} H 19 V ${bottom - 1} H 14 V ${bottom - 2} H 12 V ${bottom - 5} H 10 Z`
    : `M 12 ${bottom - 12} H 92 V ${bottom} H 19 V ${bottom - 1} H 14 V ${bottom - 2} H 12 Z`;
  const feather = isGs4 ? '' : `
    ${gradient('edge-fade', 'x', [[10, 'transparent'], [17, 'white'], [95, 'white'], [103, 'transparent']])}
    <mask id="edge-mask" mask-type="alpha">
      <path d="${edge}" fill="url(#edge-fade)"/>
    </mask>`;
  return `
    <defs>
      ${feather}
      ${gradient('black-front-edge', 'y', [
        [capEnd - 12, '#24211e00'], [shadow - 7, '#252321'],
        [shadow - 5.25, '#110f0d'], [shadow - 2.5, '#0a0906'],
        [shadow - 0.5, '#030301'], [shadow + 1, '#000000'],
        [shadow + 2.5, '#000000'], [shadow + 3.5, '#110f0d'],
      ])}
      <radialGradient id="black-edge-reflection" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1"
        gradientTransform="translate(${center} ${shadow - 3.5}) scale(30 6.5)">
        <stop stop-color="#1b1916" stop-opacity=".75"/>
        <stop offset=".55" stop-color="#191714" stop-opacity=".55"/>
        <stop offset="1" stop-color="#191714" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <g${isGs4 ? '' : ' mask="url(#edge-mask)"'}>
      <path d="${edge}" fill="url(#black-front-edge)"/>
      <path d="${edge}" fill="url(#black-edge-reflection)"/>
    </g>`;
}

function blackKey(pose: Pose, key: typeof fs4 | typeof gs4 | typeof as4): string {
  const sharedProfile = key.note !== fs4.note;
  const isAs4 = key.note === as4.note;
  const isGs4 = key.note === gs4.note;
  const { blackBack: back } = pose;
  const rim = sharedProfile ? 352 + pose.frame * 0.6 : pose.rim;
  const rimLight = sharedProfile ? rim - 1.5 + Math.min((pose.frame - 5) / 10, (20 - pose.frame) / 20) : pose.rimLight;
  const capEnd = sharedProfile ? 428 + pose.frame * (isAs4 ? 0.4 : 0.5) : pose.capEnd;
  // The photographed shadow rises farther above the outline on G♯.
  const shadow = capEnd - (isGs4 ? pose.frame * pose.frame * 0.01
    : isAs4 ? pose.frame * pose.frame * 0.005 : 2 + pose.frame * 0.07);
  // The lit slope shortens on press.
  const falloff = capEnd - 6 - pose.frame * 0.2;
  // The right bevel flares outward, carrying the glint away from the face.
  const rightBevel = isGs4 ? `
    <path d="M 96 ${rim} H 108 Q 110 ${rim + 25} 110 ${capEnd - 17}
      Q 110 ${capEnd - 7} 101 ${capEnd - 3} H 94
      Q 99 ${falloff - 19} 95 ${rim + 24} Z" fill="url(#gs-bevel)"/>
    <path d="M 98.5 ${rim} H 108 Q 110 ${rim + 25} 110 ${falloff - 9}
      Q 110 ${falloff - 5} 108 ${falloff - 4}
      C 104 ${falloff - 21} 100 ${rim + 33} 98.5 ${rim} Z" fill="url(#gs-glint)"/>` : '';
  const graphite = isAs4
    ? ['#121315', '#181a1d', '#1f2025', '#25272d', '#27292f', '#2a2b30', '#313237', '#36373c', '#404147']
    : sharedProfile ? ['#111213', '#191a1d', '#202126', '#25272d', '#292a2f', '#2c2d31', '#333438', '#3c3d41', '#44454a']
    : pose.black;
  const outline = `M 26 ${back} H 85 Q 107 ${back} 108 ${back + 23}
    L 112 ${capEnd - 22} Q 113 ${capEnd} 94 ${capEnd} H 19
    Q 3 ${capEnd} 3 ${capEnd - 22} L 4 ${back + 24} Q 4 ${back} 26 ${back} Z`;
  const bevel = `M 34 ${back + 4} H 79 Q 99 ${back + 4} 99 ${back + 20}
    C 97 120 94.5 246 91.5 ${rim - 22} Q 91 ${rim} 75 ${rim} H 37
    Q 17 ${rim} 17 ${rim - 23} L 20 ${back + 23} Q 20 ${back + 4} 34 ${back + 4} Z`;
  const face = `M 35 ${back + 7} H 79 Q 94 ${back + 7} 94 ${back + 23}
    L 89 ${rim - 22} Q 88 ${rim - 4} 74 ${rim - 4} H 38
    Q 23 ${rim - 4} 23 ${rim - 23} L 26 ${back + 26} Q 26 ${back + 7} 35 ${back + 7} Z`;
  const rows = [20, 34, 53, 88, 152, 218, 274, 314, 337].map(row => row + back - 4);
  const slope = `M 34 ${rim - 4} H 77 Q 92 ${rim - 2} 94 ${rim + 17}
    L 102 ${capEnd - 10} Q 98 ${capEnd - 5} 91 ${capEnd - 5} H 21
    Q 14 ${capEnd - 5} 12 ${capEnd - 12} L 19 ${rim + 18} Q 23 ${rim - 4} 34 ${rim - 4} Z`;
  // The PNG’s left reflection hugs the side almost to the front. The right
  // corner starts bending earlier and catches light mainly along the turn.
  const highlight = `M 23 ${back + 21} C 21 132 16.9 259 16.45 ${rimLight - (isAs4 ? 33 : 24)}
    C 15.8 ${rimLight - (isAs4 ? 14 : 8)} 15.5 ${rimLight - 1.8} 29 ${rimLight - 0.5}
    Q 35 ${rimLight + 0.4} 42 ${rimLight + 0.4}
    H 75 C 85 ${rimLight + 0.2} 89.2 ${rimLight - 6} 89.5 ${rimLight - 22}
    C 91 ${rimLight - 63} 96 132 98 ${back + 21}`;
  // The narrow dark seam separates the right rim from the wider outer wall.
  const rightSeam = `M 101 ${back + 44}
    C 99.5 159 96.5 267 92.5 ${rimLight - 19}
    Q 91.5 ${rimLight - 3} 82 ${rimLight + 2.5}
    Q 95 ${rimLight + 2} 97 ${rimLight - 19}
    C 101 252 103 147 101 ${back + 44} Z`;
  const leftSeam = `M 17 ${back + 56}
    C 15 158 12 256 11 ${rimLight - 17}
    Q 11 ${rimLight - 4} 16 ${rimLight + 3}
    Q 15 ${rimLight - 5} 14 ${rimLight - 17}
    C 14 255 17 158 17 ${back + 56} Z`;
  const leftReflection = `M 14 ${rimLight - 24}
    C 13.5 ${rimLight - 9} 14 ${rimLight - 0.8} 27 ${rimLight + 1.9}
    Q 33 ${rimLight + 2.8} 42 ${rimLight + 1.7}
    C 29 ${rimLight - 1.1} 23 ${rimLight - 4} 20.5 ${rimLight - 12}
    Q 18 ${rimLight - 18} 17.8 ${rimLight - 25} Z`;
  const rightReflection = `M 90 ${rimLight - 23}
    C 92 ${rimLight - 10} 92 ${rimLight + 0.2} 80 ${rimLight + 2.5}
    Q 74 ${rimLight + 3.2} 65 ${rimLight + 1.3}
    C 77 ${rimLight - 0.4} 82 ${rimLight - 4.5} 85 ${rimLight - 11}
    L 89 ${rimLight - 24} Z`;
  // On G♯ the side and front highlights meet outside the shared rim stroke.
  // The moving front arc overlaps this side reflection above the bevel.
  const rimCorner = isGs4 ? `
    <path d="M 87 ${rimLight - 36} Q 98 ${rimLight - 36} 97 ${rimLight - 14}
      L 96 ${rimLight - 3} L 90 ${rimLight - 2} L 84 ${rimLight}
      Q 86 ${rimLight - 26} 87 ${rimLight - 36} Z" fill="url(#gs-right-rim)"/>
    <path d="M 66 ${rimLight} Q 69 ${rimLight - 5} 76 ${rimLight - 5}
      Q 84 ${rimLight - 6} 87 ${rimLight - 13}
      L 89 ${rimLight - 8} Q 89 ${rimLight + 1} 93 ${rimLight + 8}
      Q 83 ${rimLight + 2} 66 ${rimLight + 2} Z" fill="url(#gs-turn)"/>
    <rect x="76" y="${rimLight - 14}" width="22" height="22" fill="url(#gs-corner)"/>` : '';
  // The highlight sits just behind the face. Keep the paint inside the opaque back edge.
  const backCrest = back + 5.1 + pose.frame * 0.02;
  const backStrip = `x="26" y="${Math.ceil(back)}" width="59" height="16"`;
  // The left reflection turns inside a dark outer wall, then widens down the side.
  const backLeft = `M 26 ${back + 1.5} Q 5 ${back + 1.5} 5 ${back + 24}
    L 4 ${back + 28} V ${back + 72} H 11.5
    C 13 ${back + 25} 9 ${back + 4} 26 ${back + 3} Z`;
  // The straight wall narrows as the reflection approaches the outer edge.
  const leftWall = `x="4" y="${back + 50}" width="10" height="130"`;
  // The G♯ cavity widens by one native column at a time. Cover its lip
  // through travel so the dark bed cannot show through the sloping outline.
  const wallTop = Math.round(69 + pose.frame * 0.4);
  const wallMiddle = Math.round(166 + pose.frame * 0.5);
  const wallBottom = Math.round(264 + pose.frame * 0.55);
  // The last step starts at the rim break and shortens as the cap travels.
  // The outer column covers nine tenths of a pixel along the cavity edge.
  const wallStart = rim + 9;
  const wallEnd = capEnd - 17 - pose.frame * 0.15;
  const wallStrip = `y="${wallStart}" height="${wallEnd - wallStart}"`;
  // The dark groove bends around the back of the cap and runs under the side reflection.
  const backCorner = `M 95 ${back + 3} Q 106 ${back + 6} 106.9 ${back + 24}
    L 107.9 ${back + 33} V ${rim - 274} L 102 ${rim - 252} H 93 Z`;
  // Both reflections follow the same taper. Fade the wider, dimmer upper
  // reflection behind the lower one so the corner keeps its own glint.
  const sideRim = isGs4 ? `
    <path d="M 108 ${wallTop} H 110 V ${wallMiddle} H 111 V ${wallBottom}
      H 112 V ${wallStart} H 110 V ${rim - 136} H 109 V ${rim - 184} H 108 Z"
      fill="url(#gs-right-wall)"/>
    <rect x="111" width="1" ${wallStrip} fill="url(#gs-wall-end)"/>
    <rect x="112" width=".9" ${wallStrip} fill="url(#gs-wall-edge)"/>
    <path d="M 110 ${wallTop} h 1 V ${wallMiddle} h 1 V ${wallBottom} h -1 V ${wallMiddle} h -1 Z"
      fill="#41403e" opacity=".1"/>
    <path d="${backCorner}" fill="url(#gs-back-rim)"/>
    <path d="${backCorner}" fill="url(#gs-back-shade)"/>
    <g transform="translate(0 ${rim - 30}) skewX(-1.3)">
      <g mask="url(#gs-upper-mask)">
        <rect x="86" y="-244" width="14" height="160" fill="url(#gs-upper)"/>
        <rect x="86" y="-244" width="14" height="160" fill="url(#gs-upper-shade)"/>
      </g>
      <g mask="url(#gs-side-mask)">
        <rect x="86" y="-114" width="12" height="124" fill="url(#gs-side)"/>
        <rect x="86" y="-114" width="12" height="124" fill="url(#gs-side-shade)"/>
      </g>
    </g>` : '';
  return `
    <defs>
      ${gradient('edges', 'x', [[3, '#070708'], [10, '#343436'], [17, '#101012'], [29, '#171719'],
        [86, '#1c1c1d'], [97, '#151515'], [100, isAs4 ? '#302d2a' : '#42403b'], [104, isAs4 ? '#272626' : '#303030'], [112, '#101011']])}
      ${gradient('edge-glint', 'y', [[back + 5, '#070708'], [65, '#141417'], [170, '#252527'],
        [rim, '#373738'], [capEnd - 8, '#282826'], [capEnd, '#080808']])}
      ${isGs4 ? gradient('gs-bevel', 'y', [[rim, 'rgba(24, 23, 23, .6)'], [rim + 8, '#1b1a19'],
        [rim + 30, '#282522'], [falloff - 22, '#272420'], [falloff - 10, '#23201c'],
        [falloff - 2, '#211f1c'], [falloff + 2, '#0f0d0a'], [capEnd - 3, '#080705']]) +
        gradient('gs-glint', 'y', [[rim, '#393633'], [rim + 26, '#383532'],
          [falloff - 26, '#403b38'], [falloff - 15, '#393632'], [falloff - 4, '#211e1a']]) : ''}
      ${gradient('bevel', 'y', [[back, '#101012'], [78, '#1a1b1f'], [210, '#292b30'],
        [rim - 18, '#414247'], [rim - 5, '#55565a'], [rim, '#2e2f33']])}
      ${gradient('graphite', 'y', [[back + 7, '#17181b'],
        ...rows.map((row, i) => [row, graphite[i]] as const), [rim - 4, sharedProfile ? '#494a50' : '#44454a']])}
      ${gradient('slope', 'y', [[rim + 3, '#0f0f0f'], [rim + 9, '#191918'], [rim + 24, '#1c1b19'],
        [falloff - 19, '#262320'], [falloff - 3, '#282420'], [falloff, '#1c1a17'], [falloff + 2, '#0e0d0a']])}
      <radialGradient id="slope-reflection" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1"
        gradientTransform="translate(${isGs4 ? 48.5 : isAs4 ? 37 : 63} ${falloff - 8}) scale(12.5 48)">
        <stop stop-color="#100f0e" stop-opacity=".65"/>
        <stop offset=".37" stop-color="#100f0e" stop-opacity=".5"/>
        <stop offset="1" stop-color="#100f0e" stop-opacity="0"/>
      </radialGradient>
      ${gradient('rim-light', 'x', sharedProfile
        ? [[16, '#b8b8bf'], [21, '#d4d3d9'], [30, isAs4 ? '#b1b1b9' : '#b6b6bf'], [43, isAs4 ? '#93959c' : '#999ba2'],
          [55, isAs4 ? '#7f8189' : '#85878e'], [72, '#94969e'], [83, '#92939a'], [89, '#60626a'], [99, '#505258']]
        : [[16, '#c2c3c8'], [24, '#caccd0'], [36, '#989ba1'],
          [55, '#82838a'], [74, '#96979d'], [83, '#999ba2'], [89, '#595a60'], [99, '#505258']])}
      <linearGradient id="right-seam" gradientUnits="userSpaceOnUse" x2="0" y2="${rimLight}">
        <stop offset=".23" stop-color="#050506" stop-opacity="0"/>
        <stop offset=".61" stop-color="#050506" stop-opacity=".65"/>
        <stop offset=".93" stop-color="#050506" stop-opacity=".86"/>
        <stop offset="1" stop-color="#050506" stop-opacity=".42"/>
      </linearGradient>
      <linearGradient id="left-seam" gradientUnits="userSpaceOnUse" x2="0" y2="${rimLight + 3}">
        <stop offset=".38" stop-color="#070707" stop-opacity="0"/>
        <stop offset=".84" stop-color="#070707" stop-opacity=".77"/>
        <stop offset=".94" stop-color="#070707" stop-opacity=".58"/>
        <stop offset="1" stop-color="#070707" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="left-reflection" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1"
        fx="-.23" fy="0" gradientTransform="translate(22.4 ${rimLight - 2}) rotate(35) scale(15 7)">
        <stop stop-color="#d8d9dc" stop-opacity=".81"/>
        <stop offset=".38" stop-color="#c8c9cd" stop-opacity=".58"/>
        <stop offset=".73" stop-color="#9c9ea5" stop-opacity=".37"/>
        <stop offset="1" stop-color="#767780" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="right-reflection" gradientUnits="userSpaceOnUse" x2="0" y1="${rimLight - 23}" y2="${rimLight + 3}">
        <stop stop-color="#b9bac0" stop-opacity="0"/>
        <stop offset=".64" stop-color="#b9bac0" stop-opacity=".28"/>
        <stop offset=".88" stop-color="#b9bac0" stop-opacity=".5"/>
        <stop offset="1" stop-color="#6e6f77" stop-opacity=".53"/>
      </linearGradient>
      ${isGs4 ? `<linearGradient id="gs-right-rim" gradientUnits="userSpaceOnUse"
        x1="86" y1="${rimLight - 16}" x2="96" y2="${rimLight - 15.1}">
        <stop stop-color="#393b40"/>
        <stop offset=".18" stop-color="#383a40"/>
        <stop offset=".43" stop-color="#5f6166"/>
        <stop offset=".54" stop-color="#606267"/>
        <stop offset=".65" stop-color="#4c4e54"/>
        <stop offset=".90" stop-color="#151617"/>
        <stop offset="1" stop-color="#0d0e0e"/>
      </linearGradient>
      <linearGradient id="gs-turn" gradientUnits="userSpaceOnUse"
        x1="67" y1="${rimLight - 4.5}" x2="67.68" y2="${rimLight + 3}">
        <stop stop-color="#393b41"/>
        <stop offset=".23" stop-color="#47484d"/>
        <stop offset=".54" stop-color="#92949a"/>
        <stop offset=".69" stop-color="#73757a"/>
        <stop offset="1" stop-color="#292a2c"/>
      </linearGradient>
      <radialGradient id="gs-corner" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1"
        gradientTransform="translate(87.8 ${rimLight - 5.7}) rotate(-65) scale(8.5 4.2)" fx="-.35">
        <stop stop-color="#a5a6ad"/>
        <stop offset=".57" stop-color="#80828a" stop-opacity=".76"/>
        <stop offset="1" stop-color="#72747b" stop-opacity="0"/>
      </radialGradient>
      ${gradient('gs-back-light', 'y', [[backCrest - 4.5, '#010101'], [backCrest - 3.5, '#030303'],
        [backCrest - 2, '#0d0d0e'], [backCrest, '#191a1c'], [backCrest + 2.5, '#101113']])}
      ${gradient('gs-back-falloff', 'x', [[26, 'rgba(0, 0, 0, .14)'], [46, 'transparent'],
        [68, 'transparent'], [85, 'rgba(0, 0, 0, .16)']])}
      ${gradient('gs-back-left', 'y', [[back, '#040404'], [back + 16, '#010101'],
        [back + 50, '#030303'], [back + 72, 'rgba(3, 3, 3, 0)']])}
      ${gradient('gs-left-shade', 'y', [[back + 4, '#030305'], [back + 11, '#0b0b0e'],
        [back + 23, '#111114'], [back + 38, 'rgba(17, 17, 20, 0)']])}
      ${gradient('gs-left-turn', 'y', [[backCrest, '#18191b'], [back + 15, '#131416'],
        [back + 30, '#1a1b1f'], [back + 57, '#303238'], [back + 72, 'rgba(48, 50, 56, 0)']])}
      ${gradient('gs-right-wall', 'y', [
        [wallTop, '#1b1b1b'], [wallTop + 35, '#201f1e'], [wallMiddle, '#262625'],
        [rim - 136, '#282726'], [wallBottom, '#2b2927'], [rim - 40, '#2a2725'],
        [rim + 9, '#24211f'],
      ])}
      ${gradient('gs-wall-end', 'y', [
        [wallStart, '#22201d'], [wallEnd - 16, '#24221f'], [wallEnd - 10, '#24221f'], [wallEnd, '#201d1a'],
      ])}
      ${gradient('gs-wall-edge', 'y', [
        [wallStart, pose.frame < 10 ? '#13110f' : '#12100e'],
        [wallEnd - 12, pose.frame < 10 ? '#141210' : '#13110f'], [wallEnd, '#110f0d'],
      ])}
      <linearGradient id="gs-left-wall" gradientUnits="userSpaceOnUse"
        x1="4" y1="${back + 110}" x2="14" y2="${back + 110.16}">
        <stop stop-color="#030303"/>
        <stop offset=".45" stop-color="#000000"/>
        <stop offset=".55" stop-color="#060606"/>
        <stop offset=".65" stop-color="#121212"/>
        <stop offset=".75" stop-color="#222222"/>
        <stop offset=".87" stop-color="#30302f"/>
        <stop offset="1" stop-color="#303030" stop-opacity="0"/>
      </linearGradient>
      ${gradient('gs-wall-shade', 'y', [[back + 50, 'rgba(0, 0, 0, .4)'], [back + 118, 'transparent']])}
      ${gradient('gs-wall-fade', 'y', [[back + 50, 'transparent'], [back + 57, 'white'],
        [back + 151, 'white'], [back + 180, 'transparent']])}
      <mask id="gs-wall-mask" mask-type="alpha" maskUnits="userSpaceOnUse" ${leftWall}>
        <rect ${leftWall} fill="url(#gs-wall-fade)"/>
      </mask>
      <linearGradient id="gs-back-rim" gradientUnits="userSpaceOnUse"
        x1="94" y1="${back + 40}" x2="109" y2="${back + 40.53}">
        <stop stop-color="#1f2025"/>
        <stop offset=".27" stop-color="#232429"/>
        <stop offset=".4" stop-color="#1b1d21"/>
        <stop offset=".62" stop-color="#08090c"/>
        <stop offset=".71" stop-color="#090a0d"/>
        <stop offset="1" stop-color="#232425"/>
      </linearGradient>
      ${gradient('gs-back-shade', 'y', [[back + 3, 'rgba(0, 0, 0, .75)'],
        [back + 15, 'rgba(0, 0, 0, .54)'], [back + 32, 'rgba(0, 0, 0, .32)'], [back + 68, 'transparent']])}
      ${gradient('gs-upper', 'x', [[86, '#393b40'], [88.8, '#28292e'], [90, '#2c2d32'],
        [92.3, '#484a50'], [93.4, '#44464c'], [94.5, '#24262a'], [96, '#010204'],
        [96.8, '#030407'], [98, '#161719'], [99.5, '#303133'], [100, 'transparent']])}
      ${gradient('gs-upper-shade', 'y', [[-244, 'rgba(17, 18, 19, .53)'], [-170, 'rgba(8, 8, 9, .25)'],
        [-150, 'rgba(7, 7, 8, .22)'], [-108, 'transparent']])}
      ${gradient('gs-upper-fade', 'y', [[-244, 'transparent'], [-222, 'white'], [-104, 'white'], [-84, 'transparent']])}
      <mask id="gs-upper-mask" mask-type="alpha" maskUnits="userSpaceOnUse" x="86" y="-244" width="14" height="160">
        <rect x="86" y="-244" width="14" height="160" fill="url(#gs-upper-fade)"/>
      </mask>
      ${gradient('gs-side', 'x', [[86, '#393a3e'], [87.5, '#36373b'], [89, '#2f3035'],
        [90.5, '#434449'], [92, '#64666b'], [93, '#53555a'], [94.5, '#23262b'],
        [95.7, '#090a0c'], [96.5, '#070709'], [98, 'rgba(22, 23, 26, 0)']])}
      ${gradient('gs-side-shade', 'y', [[-114, 'rgba(0, 0, 0, .3)'], [-84, 'rgba(0, 0, 0, .18)'],
        [-50, 'rgba(0, 0, 0, .09)'], [-24, 'rgba(0, 0, 0, .05)'], [0, 'transparent']])}
      ${gradient('gs-side-fade', 'y', [[-114, 'transparent'], [-84, 'white'], [0, 'white'], [10, 'transparent']])}
      <mask id="gs-side-mask" mask-type="alpha" maskUnits="userSpaceOnUse" x="86" y="-114" width="12" height="124">
        <rect x="86" y="-114" width="12" height="124" fill="url(#gs-side-fade)"/>
      </mask>` : ''}
      <linearGradient id="rim-fade" gradientUnits="userSpaceOnUse" x2="0" y2="${rim - 14}">
        <stop offset=".17" stop-color="white" stop-opacity="0"/>
        <stop offset=".48" stop-color="white" stop-opacity=".52"/>
        <stop offset=".75" stop-color="white" stop-opacity=".76"/>
        <stop offset="1" stop-color="white"/>
      </linearGradient>
      <mask id="rim-light-mask" mask-type="alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="116" height="466">
        <rect width="116" height="466" fill="url(#rim-fade)"/>
      </mask>
      <clipPath id="cap-edge"><path d="${outline}"/></clipPath>
    </defs>
    <path d="${outline}" fill="url(#edges)"/>
    <rect x="4" y="${back}" width="108" height="${capEnd - back}" clip-path="url(#cap-edge)"
      fill="url(#edge-glint)" opacity=".5"/>
    <path d="${slope}" fill="url(#slope)"/>
    <path d="${slope}" fill="url(#slope-reflection)"/>
    ${blackFrontEdge(capEnd, shadow, isGs4, isGs4 ? 48 : isAs4 ? 37 : 57)}
    ${rightBevel}
    <path d="${bevel}" fill="url(#bevel)"/>
    <path d="${face}" fill="url(#graphite)"/>
    ${isGs4 ? `
    <path d="M 12 ${back + 8} L 21 ${back + 3} L 19 ${back + 38} H 12 Z" fill="url(#gs-left-shade)"/>
    <path d="${backLeft}" fill="url(#gs-back-left)"/>
    <path d="M 26 ${backCrest - 1} V ${backCrest + 2}
      Q 23 ${back + 8} 23 ${back + 19} L 24 ${back + 72} H 20
      L 21 ${back + 17} Q 21 ${back + 7} 26 ${backCrest - 1} Z" fill="url(#gs-left-turn)"/>
    <g mask="url(#gs-wall-mask)">
      <rect ${leftWall} fill="url(#gs-left-wall)"/>
      <rect ${leftWall} fill="url(#gs-wall-shade)"/>
    </g>
    <rect ${backStrip} fill="url(#gs-back-light)"/>
    <rect ${backStrip} fill="url(#gs-back-falloff)"/>` : ''}
    <path d="${rightSeam}" fill="url(#right-seam)"/>
    <path d="${leftSeam}" fill="url(#left-seam)"/>
    ${isGs4 ? gsLowerWall(back, rim, capEnd, falloff) : ''}
    <path d="${leftReflection}" fill="url(#left-reflection)"/>
    <path d="${rightReflection}" fill="url(#right-reflection)"/>
    <path d="${highlight}" fill="none" stroke="url(#rim-light)" stroke-width="3.2"
      stroke-linecap="round" mask="url(#rim-light-mask)"/>
    ${rimCorner}
    ${isGs4 ? gsInnerRim(rim) + gsFrontRim(rim, pose.frame, capEnd) : ''}
    ${sideRim}
    ${isGs4 ? gsUpperReflection(pose.frame) + gsLowerReflection(pose.frame, rim)
      : blackReflections(pose.frame, rim, capEnd, isAs4)}
    ${isAs4 ? asRimReflections(pose.frame, rim) : ''}`;
}

export function svgKey(key: VectorKey, pose: Pose): string {
  const { width, height } = ivoryKeyBounds.get(key.note)!;
  const artwork = key.note === fs4.note || key.note === gs4.note || key.note === as4.note ? blackKey(pose, key)
    : key.note === d4.note ? d4Key(pose)
      : key.note === f4.note ? f4Key(pose)
        : key.note === a4.note ? a4Key(pose)
          : key.note === b4.note ? b4Key(pose) : whiteKey(pose, key.note === g4.note);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"
    viewBox="0 0 ${width} ${height}">${artwork}</svg>`;
}
