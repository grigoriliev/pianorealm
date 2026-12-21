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

function whiteKey(pose: Pose, isG4: boolean): string {
  const { whiteBack: back, lip } = pose;
  const toe = isG4 ? pose.toe : pose.e4Toe;
  const shoulder = isG4 ? 437 + pose.frame / 2 : pose.shoulder;
  const paths = isG4 ? g4Paths : e4Paths;
  const { silhouette, rim, face } = paths(back, shoulder, lip, toe);
  const colors = isG4 ? pose.g4 : pose.white;
  const rows = [23, 39, 60, 95, 155, 290, 445, 525, 690];
  return `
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
    ${isG4 ? '' : e4Bevel(back, shoulder, lip, toe)}`;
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
      <path d="${shoulderLight}" fill="none" stroke="url(#a-shoulder-light)" stroke-width="2.3" stroke-linecap="round"/>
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
  const top = pose.frame / 20;
  const tint = Math.round(196 - top * 7);
  return `
    <defs>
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
      <path d="${crest}" fill="none" stroke="url(#f-crest)" stroke-width="3.4"/>
    </g>`;
}

function blackKey(pose: Pose, key: typeof fs4 | typeof gs4 | typeof as4): string {
  const sharedProfile = key.note !== fs4.note;
  const isAs4 = key.note === as4.note;
  const { blackBack: back } = pose;
  const rim = sharedProfile ? 352 + pose.frame * 0.6 : pose.rim;
  const rimLight = sharedProfile ? rim - 1.5 + Math.min((pose.frame - 5) / 10, (20 - pose.frame) / 20) : pose.rimLight;
  const capEnd = sharedProfile ? 428 + pose.frame * (isAs4 ? 0.4 : 0.5) : pose.capEnd;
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
  return `
    <defs>
      ${gradient('edges', 'x', [[3, '#070708'], [10, '#343436'], [17, '#101012'], [29, '#171719'],
        [86, '#1c1c1d'], [97, '#151515'], [100, isAs4 ? '#302d2a' : '#42403b'], [104, isAs4 ? '#272626' : '#303030'], [112, '#101011']])}
      ${gradient('edge-glint', 'y', [[back + 5, '#070708'], [65, '#141417'], [170, '#252527'],
        [rim, '#373738'], [capEnd - 8, '#282826'], [capEnd, '#080808']])}
      ${gradient('bevel', 'y', [[back, '#101012'], [78, '#1a1b1f'], [210, '#292b30'],
        [rim - 18, '#414247'], [rim - 5, '#55565a'], [rim, '#2e2f33']])}
      ${gradient('graphite', 'y', [[back + 7, '#17181b'],
        ...rows.map((row, i) => [row, graphite[i]] as const), [rim - 4, sharedProfile ? '#494a50' : '#44454a']])}
      ${gradient('slope', 'y', sharedProfile
        ? [[rim - 1, '#121213'], [rim + 7, '#1a1a19'], [rim + 21, '#1c1b19'],
          [capEnd - 20, isAs4 ? '#1f1d1a' : '#24211e'], [capEnd - 9, isAs4 ? '#262320' : '#292622'], [capEnd - 5, '#211f1b'],
          [capEnd - 2, '#11110e']]
        : [[rim - 1, '#121213'], [rim + 10, '#191918'],
          [capEnd - 20, '#21201c'], [capEnd - 9, '#181814'], [capEnd - 3, '#090909']])}
      <radialGradient id="slope-reflection" cx="${isAs4 ? '.60' : sharedProfile ? '.68' : '.27'}" cy=".82" r=".43">
        <stop stop-color="#887d70" stop-opacity="${isAs4 ? '.06' : sharedProfile ? '.08' : '.23'}"/>
        <stop offset="1" stop-color="#887d70" stop-opacity="0"/>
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
      ${sharedProfile ? gradient('gs-right-rim', 'y', [[rimLight - 35, 'rgba(126, 128, 136, 0)'],
        [rimLight - 23, 'rgba(126, 128, 136, .72)'], [rimLight - 11, 'rgba(120, 122, 130, .72)'],
        [rimLight, 'rgba(105, 107, 114, 0)']]) : ''}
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
    <path d="${bevel}" fill="url(#bevel)"/>
    <path d="${face}" fill="url(#graphite)"/>
    <path d="${rightSeam}" fill="url(#right-seam)"/>
    <path d="${leftSeam}" fill="url(#left-seam)"/>
    <path d="${leftReflection}" fill="url(#left-reflection)"/>
    <path d="${rightReflection}" fill="url(#right-reflection)"/>
    ${sharedProfile ? `<path d="M 91 ${rimLight - 36} L 96 ${rimLight - 33}
      C ${isAs4 ? 98 : 95} ${rimLight - 15} ${isAs4 ? 95 : 93} ${rimLight - 7} 86 ${rimLight}
      L 83 ${rimLight - 2} Q ${isAs4 ? 83 : 90} ${rimLight - 10} 91 ${rimLight - 36} Z" fill="url(#gs-right-rim)"/>` : ''}
    <path d="${highlight}" fill="none" stroke="url(#rim-light)" stroke-width="3.2"
      stroke-linecap="round" mask="url(#rim-light-mask)"/>`;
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
