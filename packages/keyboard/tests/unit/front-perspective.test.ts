import { describe, expect, it } from 'vitest';
import { createFrontProjection, projectedFace } from '../../src/geometry/front-perspective.js';
import { PianoKeyboard } from '../../src/index.js';

describe('Front perspective projection', () => {
  const camera = createFrontProjection(140, 100);

  it('foreshortens the keyboard and inverts interior points', () => {
    expect(camera.height).toBe(58);
    expect(camera.point(140, 0).x - camera.point(0, 0).x).toBeCloseTo(140 * 0.94);
    expect(camera.point(0, 100)).toMatchObject({ x: 0, y: 58 });
    for (const [x, y] of [[0, 40], [22, 33], [65, 50], [135, 95]]) {
      const point = camera.point(x, y);
      const inverse = camera.unproject(point.x, point.y)!;
      expect(inverse.x).toBeCloseTo(x);
      expect(inverse.y).toBeCloseTo(y);
    }
    expect(camera.unproject(0, 0)).toBeNull();
    expect(camera.unproject(139, 0)).toBeNull();
    expect(camera.unproject(70, 58)).toBeNull();
  });

  it.each(['white', 'black'] as const)('keeps the %s front edge fixed as the visible face compresses', kind => {
    const bounds = { x: 30, y: 0, width: 12, height: 60 };
    const vertices = (travel: number) => projectedFace(camera, bounds, kind, travel).split(' ');
    const [rest, mid, pressed] = [vertices(0), vertices(0.5), vertices(1)];
    const y = (vertex: string) => Number(vertex.split(',')[1]);
    expect(y(mid[0])).toBeGreaterThan(y(rest[0]));
    expect(y(pressed[0])).toBeGreaterThan(y(mid[0]));
    expect(pressed.slice(2)).toEqual(rest.slice(2));
    expect(mid.slice(2)).toEqual(rest.slice(2));
  });

  it.each([{ from: 21, to: 108 }, { from: 61, to: 63 }, { from: 61, to: 61 }])(
    'exports all notes in projected range $from–$to with settled faces',
    range => {
      const svg = PianoKeyboard.renderToSVG({
        range, skin: 'realistic', view: 'front-perspective', pressedKeys: [range.from],
        appearance: { cornerRadius: 100 }, idPrefix: 'front',
      });
      expect(svg.match(/<polygon data-note=/g)).toHaveLength(range.to - range.from + 1);
      expect(svg.match(/data-key-front-face=/g)).toHaveLength(range.to - range.from + 1);
      expect(svg).not.toMatch(/<(script|image|animate)\b/);
    },
  );
});
