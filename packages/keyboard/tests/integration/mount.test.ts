import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PianoKeyboard } from '../../src/index.js';
import type { KeyboardEventMap, KeyboardExtension, KeyboardOptions, KeyboardOptionsPatch, NoteInput } from '../../src/index.js';
import { calculateLayout } from '../../src/geometry/layout.js';
import { createFrontProjection } from '../../src/geometry/front-perspective.js';
import { normalizeConfig } from '../../src/config/normalize.js';
import { buildScene } from '../../src/scene/build-scene.js';
import { minimalAppearance } from '../../src/skins/appearance.js';
import { SVG_NS } from '../../src/svg/attributes.js';
import { serializeScene } from '../../src/svg/serialize.js';

let dom: JSDOM;
let container: HTMLElement;
let instances: PianoKeyboard[];

beforeEach(() => {
  dom = new JSDOM('<div id="host" style="color: red"><p>Host content</p></div><div id="other"></div>', {
    url: 'https://pianorealm.test/',
  });
  container = dom.window.document.getElementById('host')!;
  instances = [];
});

afterEach(() => {
  instances.forEach(piano => piano.destroy());
  dom.window.close();
});

function mount(options: Omit<KeyboardOptions, 'container'> = {}, host = container): PianoKeyboard {
  const piano = new PianoKeyboard({ container: host, ...options });
  instances.push(piano);
  return piano;
}

function setContentSize(width: number, height: number, padding = 0, border = 0, host = container): void {
  Object.defineProperties(host, {
    clientWidth: { configurable: true, value: Math.round(width + 2 * padding) },
    clientHeight: { configurable: true, value: Math.round(height + 2 * padding) },
    getClientRects: { configurable: true, value: () => ({ length: 1 }) },
  });
  Object.assign(host.style, {
    boxSizing: border ? 'border-box' : 'content-box',
    padding: `${padding}px`,
    border: `${border}px solid black`,
    width: `${width + (border ? 2 * (padding + border) : 0)}px`,
    height: `${height + (border ? 2 * (padding + border) : 0)}px`,
  });
}

function notes(root: Element): string[] {
  return Array.from(root.querySelectorAll('[data-note]'), node => node.getAttribute('data-note')!);
}

function svg(host = container): SVGSVGElement {
  return host.querySelector('svg')!;
}

function visiblePressed(root: Element, fill: string = minimalAppearance.pressed): number[] {
  return Array.from(root.querySelectorAll(`[data-note][fill="${fill}"]`),
    element => Number(element.getAttribute('data-note'))).sort((a, b) => a - b);
}

describe('mounted keyboard', () => {
  it('uses the default range and provides a named, namespaced display image', () => {
    mount({ sizing: { mode: 'fixed' } });
    const root = svg();
    expect(root.namespaceURI).toBe(SVG_NS);
    expect(Array.from(root.children).every(child => child.namespaceURI === SVG_NS)).toBe(true);
    expect(root.getAttribute('role')).toBe('img');
    expect(root.getAttribute('aria-label')).toBe('Horizontal piano keyboard, A0 to C8');
    expect(root.hasAttribute('tabindex')).toBe(false);
    expect(notes(root)).toHaveLength(88);
    expect(root.getAttribute('viewBox')).toBe('0 0 1040 100');
    expect(root.getAttribute('width')).toBe('1040');
    expect(root.getAttribute('height')).toBe('100');
    expect(root.getAttribute('preserveAspectRatio')).toBe('xMidYMid meet');
    expect(root.getAttribute('overflow')).toBe('hidden');
  });

  it('stages atomic range and orientation updates and retains explicit fixed sizing axes', () => {
    const piano = mount({
      range: { from: 'C#4', to: 'D#4' },
      sizing: { mode: 'fixed', width: 100 },
      notation: { octaveOffset: 1 },
    });
    const before = svg();
    expect(notes(before)).toEqual(['50', '49', '51']);
    expect(before.getAttribute('viewBox')).toBe('0 0 32 100');
    expect(() => piano.setRange(61, 60)).toThrow(RangeError);
    expect(() => piano.setRange('H4', 'C4')).toThrow(TypeError);
    expect(() => piano.setOrientation('diagonal' as 'vertical')).toThrow(TypeError);
    expect(() => piano.setOrientation(undefined as unknown as 'vertical')).toThrow(TypeError);
    expect(svg()).toBe(before);

    piano.setRange(61, 63);
    expect(notes(svg())).toEqual(['62', '61', '63']);
    expect(svg().getAttribute('aria-label')).toBe('Horizontal piano keyboard, C#5 to D#5');
    piano.setOrientation('vertical');
    expect(notes(svg())).toEqual(['62', '61', '63']);
    expect(svg().getAttribute('viewBox')).toBe('0 0 100 32');
    expect(svg().getAttribute('width')).toBe('100');
    expect(svg().getAttribute('height')).toBe('32');
  });

  it('handles invalid construction, single ownership, cleanup and remount independently', () => {
    const child = container.firstElementChild;
    expect(() => new PianoKeyboard({ container: {} as HTMLElement })).toThrow(TypeError);
    expect(() => new PianoKeyboard({ container, sizing: { width: 100 } })).toThrow(RangeError);
    expect(() => new PianoKeyboard({ container, markup: '<script/>' } as KeyboardOptions)).toThrow(TypeError);
    expect(() => new PianoKeyboard({ container, sizing: { mode: 'fixed', width: NaN } }))
      .toThrow(RangeError);
    expect(container.children.length).toBe(1);

    const piano = mount({ sizing: { mode: 'fixed' } });
    const other = dom.window.document.getElementById('other')!;
    mount({ sizing: { mode: 'fixed' } }, other);
    const otherSvg = svg(other);
    expect(() => new PianoKeyboard({ container })).toThrow(/already has a mounted instance/);
    piano.setRange(61, 61);
    expect(svg(other)).toBe(otherSvg);
    piano.destroy();
    piano.destroy();
    expect(() => piano.setRange(60, 61)).toThrow(/destroyed/);
    expect(() => piano.setOrientation('vertical')).toThrow(/destroyed/);
    expect(() => piano.resize()).toThrow(/destroyed/);
    expect(svg(other)).toBe(otherSvg);
    expect(container.children.length).toBe(1);
    expect(container.firstElementChild).toBe(child);
    expect(container.getAttribute('style')).toBe('color: red');
    mount({ sizing: { mode: 'fixed' } });
    expect(svg()).toBeTruthy();
  });

  it('recovers from disconnected, unavailable and zero-size hosts without changing key geometry', () => {
    container.remove();
    setContentSize(100, 100);
    const piano = mount({ range: { from: 61, to: 63 } });
    expect(svg()).toBeNull();

    dom.window.document.body.appendChild(container);
    piano.resize();
    const root = svg();
    expect(root.getAttribute('width')).toBe('100');
    const keys = Array.from(root.children).map(child => child.outerHTML);
    setContentSize(150.5, 100.25, 5, 2);
    piano.resize();
    expect(svg()).toBe(root);
    expect(root.getAttribute('width')).toBe('150.5');
    expect(root.getAttribute('height')).toBe('100.25');
    expect(Array.from(root.children).map(child => child.outerHTML)).toEqual(keys);

    setContentSize(150.5, 100.25, 5);
    piano.resize();
    expect(root.getAttribute('width')).toBe('150.5');
    expect(root.getAttribute('height')).toBe('100.25');

    Object.defineProperty(container, 'getClientRects', { value: () => ({ length: 0 }) });
    piano.resize();
    expect(svg()).toBeNull();
    setContentSize(100, 0);
    piano.resize();
    expect(svg()).toBeNull();
    piano.setOrientation('vertical');
    setContentSize(100, 80);
    piano.resize();
    expect(svg().getAttribute('viewBox')).toBe('0 0 100 32');
    expect(svg().getAttribute('height')).toBe('80');
  });

  it('observes container changes when supported, skips redundant writes and disconnects on destroy', () => {
    let notify = () => {};
    const observe = vi.fn();
    const disconnect = vi.fn();
    dom.window.ResizeObserver = class {
      constructor(callback: () => void) { notify = callback; }
      observe = observe;
      disconnect = disconnect;
      unobserve() {}
    };
    const piano = mount();
    expect(observe).toHaveBeenCalledWith(container);
    expect(svg()).toBeNull();
    setContentSize(100, 100);
    notify();
    const root = svg();
    expect(root).toBeTruthy();
    const setAttribute = vi.spyOn(root, 'setAttribute');
    notify();
    expect(setAttribute).not.toHaveBeenCalled();
    setContentSize(40, 80);
    notify();
    expect(svg()).toBe(root);
    expect(root.getAttribute('width')).toBe('40');
    piano.destroy();
    piano.destroy();
    expect(disconnect).toHaveBeenCalledTimes(1);
    notify();
    expect(svg()).toBeNull();
  });

  it('coalesces observer bursts, deduplicates fractional sizes and cancels stale work', () => {
    const listeners: (() => void)[] = [];
    const frames: FrameRequestCallback[] = [];
    const cancelFrame = vi.fn();
    dom.window.requestAnimationFrame = vi.fn(callback => frames.push(callback));
    dom.window.cancelAnimationFrame = cancelFrame;
    dom.window.ResizeObserver = class {
      constructor(notify: () => void) { listeners.push(notify); }
      observe() {}
      disconnect() {}
      unobserve() {}
    };
    const measure = vi.spyOn(dom.window, 'getComputedStyle');
    const piano = mount({ range: { from: 61, to: 63 } });
    const notify = listeners[0]!;
    setContentSize(100, 100);
    notify();
    setContentSize(150.5, 100.25);
    notify();
    notify();
    expect(frames).toHaveLength(1);
    expect(measure).not.toHaveBeenCalled();
    frames[0]!(0);
    expect(measure).toHaveBeenCalledOnce();
    const root = svg();
    const firstKey = root.querySelector('[data-note]');
    expect(root.getAttribute('width')).toBe('150.5');
    const writes = vi.spyOn(root, 'setAttribute');

    setContentSize(150.50000001, 100.25);
    notify();
    frames[1]!(0);
    expect(writes).not.toHaveBeenCalled();
    setContentSize(0.125, 0.25);
    notify();
    piano.resize();
    expect(cancelFrame).toHaveBeenLastCalledWith(3);
    expect(root.getAttribute('width')).toBe('0.125');
    expect(root.getAttribute('height')).toBe('0.25');
    expect(root.querySelector('[data-note]')).toBe(firstKey);
    measure.mockClear();
    frames[2]!(0);
    expect(measure).not.toHaveBeenCalled();

    notify();
    piano.setOptions({ sizing: { mode: 'fixed', width: 200 } });
    expect(cancelFrame).toHaveBeenLastCalledWith(4);
    expect(svg()).toBe(root);
    expect(root.getAttribute('width')).toBe('200');
    notify();
    frames[3]!(0);
    expect(frames).toHaveLength(4);
    expect(measure).not.toHaveBeenCalled();

    piano.setOptions({ sizing: undefined });
    listeners[1]!();
    piano.destroy();
    expect(cancelFrame).toHaveBeenLastCalledWith(5);
    measure.mockClear();
    frames[4]!(0);
    listeners[1]!();
    expect(measure).not.toHaveBeenCalled();
    expect(svg()).toBeNull();
  });

  it('measures independent hosts without optional APIs and preserves keys through viewport changes', () => {
    const other = dom.window.document.getElementById('other')!;
    setContentSize(150.5, 100, 0, 0, other);
    setContentSize(80, 60);
    const piano = mount({
      range: { from: 61, to: 63 }, skin: 'classic', appearance: { pressed: '#097' },
    });
    mount({ range: { from: 61, to: 61 } }, other);
    piano.setPressedKeys([0, 61, 127]);
    const root = svg();
    const key = root.querySelector('[data-note="61"]');
    expect(root.getAttribute('width')).toBe('80');
    expect(svg(other).getAttribute('width')).toBe('150.5');
    piano.setOptions({ sizing: { mode: 'fixed', width: 122, height: 110 } });
    piano.setOptions({ sizing: { width: 122.0000001 } });
    expect(svg()).toBe(root);
    expect(root.getAttribute('width')).toBe('122.0000001');
    expect(root.getAttribute('height')).toBe('110');
    expect(root.querySelector('[data-note="61"]')).toBe(key);
    piano.setOptions({ sizing: undefined });
    expect(svg()).toBe(root);
    expect(root.getAttribute('width')).toBe('80');
    const dot = root.querySelector('circle');
    piano.setOrientation('vertical');
    expect(svg()).toBe(root);
    expect(root.getAttribute('viewBox')).toBe('0 0 100 32');
    expect(root.querySelector('[data-note="61"]')).toBe(key);
    expect(root.querySelector('circle')).toBe(dot);
    expect(key?.getAttribute('width')).toBe('60');
    expect(key?.getAttribute('y')).toBe('20');
    expect(root.querySelector('linearGradient')?.getAttribute('y2')).toBe('0');
    expect(visiblePressed(svg(), '#097')).toEqual([61]);
    expect(svg().querySelectorAll('linearGradient')).toHaveLength(2);
    piano.setOptions({
      sizing: { whiteKeyWidth: 24, whiteKeyHeight: 125, blackKeyWidth: 10, blackKeyHeight: 75 },
    });
    expect(root.getAttribute('viewBox')).toBe('0 0 125 34');
    expect(root.querySelector('[data-note="61"]')).toBe(key);
    expect(key?.getAttribute('width')).toBe('75');
    expect(key?.getAttribute('height')).toBe('10');
    expect(key?.getAttribute('fill')).toBe('#097');
    expect(piano.getPressedKeys()).toEqual([0, 61, 127]);
    piano.destroy();
    expect(svg(other).getAttribute('width')).toBe('150.5');
  });

  it('rolls back a failed observer setup and releases ownership for retry', () => {
    setContentSize(100, 100);
    const child = container.firstElementChild;
    const disconnect = vi.fn();
    dom.window.ResizeObserver = class {
      observe() { throw new Error('observer setup failed'); }
      disconnect = disconnect;
      unobserve() {}
    };
    expect(() => new PianoKeyboard({ container })).toThrow('observer setup failed');
    expect(disconnect).toHaveBeenCalledOnce();
    expect(container.children.length).toBe(1);
    expect(container.firstElementChild).toBe(child);
    mount({ sizing: { mode: 'fixed' } });
    expect(svg()).toBeTruthy();
  });

  it('keeps the mounted scene and config when a valid range overflows the layout extent', () => {
    const piano = mount({
      range: { from: 60, to: 60 },
      sizing: { mode: 'fixed', whiteKeyWidth: Number.MAX_VALUE },
    });
    const before = svg();
    expect(() => piano.setRange(60, 64)).toThrow(RangeError);
    expect(svg()).toBe(before);
    piano.setOrientation('vertical');
    expect(notes(svg())).toEqual(['60']);
  });
});

describe('programmatic pressed keys', () => {
  function key(root: Element, note: number): Element {
    return root.querySelector(`[data-note="${note}"]`)!;
  }

  function watchChanges(host: Element) {
    const observer = new dom.window.MutationObserver(() => {});
    observer.observe(host, { childList: true, attributes: true, subtree: true });
    return observer;
  }

  it('changes only the corresponding key bodies and indicators, keeping every node and its geometry', () => {
    const piano = mount({ sizing: { mode: 'fixed' }, range: { from: 60, to: 67 } });
    const root = svg();
    const children = Array.from(root.children);
    const bodies = Array.from(root.querySelectorAll('[data-note]'));
    const indicators = root.querySelectorAll('circle');
    const observer = watchChanges(container);

    function expectChanges(...changed: number[]) {
      const records = observer.takeRecords();
      expect(records.map(({ attributeName }) => attributeName))
        .toEqual(changed.flatMap(() => ['fill', 'display']));
      changed.forEach((note, index) => {
        const body = key(root, note);
        expect(records[index * 2].target).toBe(body);
        expect(records[index * 2 + 1].target).toBe(indicators[bodies.indexOf(body)]);
      });
      expect(svg()).toBe(root);
      expect(root.children).toHaveLength(children.length);
      children.forEach((child, index) => expect(root.children[index]).toBe(child));
      expect(root.querySelectorAll('circle[display="inline"]')).toHaveLength(visiblePressed(root).length);
    }

    expect(piano.getPressedKeys()).toEqual([]);
    piano.pressKey('C4');
    expect(visiblePressed(root)).toEqual([60]);
    expectChanges(60);
    piano.pressKey('B#3');
    piano.releaseKey(61);
    expectChanges();

    piano.setPressedKeys(['G4', 'B#3', 64, 'E4', 60]);
    expect(visiblePressed(root)).toEqual([60, 64, 67]);
    expect(piano.getPressedKeys()).toEqual([60, 64, 67]);
    piano.getPressedKeys().pop();
    expectChanges(67, 64);
    piano.setPressedKeys([64, 'C4', 67]);
    expectChanges();

    piano.setPressedKeys([60, 'Db4', 67]);
    expect(key(root, 64).getAttribute('fill')).toBe(minimalAppearance.white);
    expect(visiblePressed(root)).toEqual([60, 61, 67]);
    expectChanges(64, 61);
    piano.releaseKey('C#4');
    expect(key(root, 61).getAttribute('fill')).toBe(minimalAppearance.black);
    expectChanges(61);
    piano.clearPressedKeys();
    expect(visiblePressed(root)).toEqual([]);
    expect(piano.getPressedKeys()).toEqual([]);
    expectChanges(60, 67);
    piano.clearPressedKeys();
    expectChanges();
    observer.disconnect();
  });

  it('retains off-range notes without DOM writes and restores them through range, orientation and resize changes', () => {
    setContentSize(100, 100);
    const piano = mount({ range: { from: 60, to: 61 }, notation: { octaveOffset: 1 } });
    const root = svg();
    const observer = watchChanges(container);
    piano.pressKey(127);
    piano.pressKey(0);
    piano.pressKey('E5');
    expect(piano.getPressedKeys()).toEqual([0, 64, 127]);
    expect(observer.takeRecords()).toEqual([]);
    piano.pressKey('C5');
    expect(visiblePressed(root)).toEqual([60]);
    observer.takeRecords();
    piano.setPressedKeys([127, 64, 60]);
    expect(observer.takeRecords()).toEqual([]);
    observer.disconnect();

    piano.setRange('E5', 'E5');
    expect(visiblePressed(svg())).toEqual([64]);
    piano.setOrientation('vertical');
    const vertical = svg();
    expect(vertical.getAttribute('viewBox')).toBe('0 0 100 20');
    expect(visiblePressed(vertical)).toEqual([64]);
    setContentSize(220, 100);
    piano.resize();
    expect(svg()).toBe(vertical);
    expect(vertical.getAttribute('width')).toBe('220');
    expect(visiblePressed(vertical)).toEqual([64]);
    setContentSize(220, 0);
    piano.resize();
    expect(svg()).toBeNull();
    piano.releaseKey('E5');
    setContentSize(220, 100);
    piano.resize();
    expect(svg()).toBe(vertical);
    expect(visiblePressed(svg())).toEqual([]);

    piano.setRange(60, 127);
    expect(visiblePressed(svg())).toEqual([60, 127]);
    piano.setOrientation('horizontal');
    expect(visiblePressed(svg())).toEqual([60, 127]);
    expect(piano.getPressedKeys()).toEqual([60, 127]);
  });

  it('rejects invalid notes and batches before changing logical or visual state', () => {
    const piano = mount({ sizing: { mode: 'fixed' } });
    piano.setPressedKeys([60, 61]);
    const root = svg();
    const before = root.outerHTML;
    const observer = watchChanges(container);

    const invalidNotes = [
      ['H4', TypeError], ['60', TypeError], [null, TypeError], [true, TypeError], [{}, TypeError],
      [NaN, RangeError], [Infinity, RangeError], [60.5, RangeError], [-1, RangeError],
      [128, RangeError], ['C-2', RangeError],
    ] as const;
    for (const [value, error] of invalidNotes) {
      const note = value as NoteInput;
      expect(() => piano.pressKey(note)).toThrow(error);
      expect(() => piano.releaseKey(note)).toThrow(error);
      expect(() => piano.setPressedKeys([67, note])).toThrow(error);
    }
    for (const collection of ['C4', new Set([60]), { 0: 60, length: 1 }, null, undefined]) {
      expect(() => piano.setPressedKeys(collection as unknown as readonly NoteInput[])).toThrow(TypeError);
    }
    expect(() => piano.setPressedKeys(Array<NoteInput>(2))).toThrow(TypeError);
    expect(piano.getPressedKeys()).toEqual([60, 61]);
    expect(svg()).toBe(root);
    expect(root.outerHTML).toBe(before);
    expect(observer.takeRecords()).toEqual([]);
    observer.disconnect();
  });

  it('keeps instance registries independent and enforces lifecycle on every state method', () => {
    const options = { sizing: { mode: 'fixed' } } as const;
    const other = dom.window.document.getElementById('other')!;
    const first = mount(options);
    const second = mount(options, other);
    const otherRoot = svg(other);
    const observer = watchChanges(other);

    first.pressKey(60);
    expect(visiblePressed(otherRoot)).toEqual([]);
    expect(observer.takeRecords()).toEqual([]);
    second.pressKey(61);
    expect(visiblePressed(svg())).toEqual([60]);
    first.destroy();
    first.destroy();
    for (const operation of [
      () => first.pressKey(61), () => first.releaseKey(60), () => first.setPressedKeys([62]),
      () => first.clearPressedKeys(), () => first.getPressedKeys(),
    ]) {
      expect(operation).toThrow(/destroyed/);
    }
    const remounted = mount(options);
    expect(remounted.getPressedKeys()).toEqual([]);
    expect(visiblePressed(svg())).toEqual([]);
    expect(second.getPressedKeys()).toEqual([61]);
    expect(svg(other)).toBe(otherRoot);
    expect(visiblePressed(otherRoot)).toEqual([61]);
    observer.disconnect();
  });
});

describe('mounted appearance', () => {
  it('applies independent pressed fills and Realistic lighting to the mounted and static keys', () => {
    const options = {
      skin: 'realistic', range: { from: 60, to: 61 }, sizing: { mode: 'fixed' },
      appearance: { pressedWhite: '#b24030' },
    } as const;
    const piano = mount(options);
    const white = svg().querySelector('[data-note="60"]')!;
    const black = svg().querySelector('[data-note="61"]')!;
    const defaultPressed = normalizeConfig({ skin: 'realistic' }).appearance.pressed;
    piano.pressKey(60);
    piano.pressKey(61);
    const fill = (node: Element) => node.getAttribute('fill');
    const lighting = (node: Element) => node.nextElementSibling?.getAttribute('display');
    expect([fill(white), fill(black)]).toEqual(['#b24030', defaultPressed]);
    expect([lighting(white), lighting(black)]).toEqual(['none', 'inline']);

    piano.setOptions({ pressedMode: 'indicator' });
    expect([fill(white), fill(black)].every(paint => paint?.startsWith('url(#'))).toBe(true);
    expect([lighting(white), lighting(black)]).toEqual(['inline', 'inline']);

    const appearance = { pressedWhite: '#b24030', pressedBlack: '#306997' };
    piano.setOptions({ appearance, pressedMode: 'color' });
    const markup = PianoKeyboard.renderToSVG({ ...options, appearance, pressedMode: 'color', pressedKeys: [60, 61] });
    const exported = new dom.window.DOMParser().parseFromString(markup, 'image/svg+xml');
    expect([fill(white), fill(black)]).toEqual(['#b24030', '#306997']);
    expect(Array.from(exported.querySelectorAll('[data-note]'), fill)).toEqual([fill(white), fill(black)]);
    expect(svg().querySelector('[data-pressed-indicator][display="inline"]')).toBeNull();
    const before = svg().outerHTML;
    expect(() => piano.setOptions({ appearance: { pressedWhite: '#000', pressedBlack: 'red' } })).toThrow();
    expect(svg().outerHTML).toBe(before);

    piano.setOptions({ appearance: { pressed: '#097', pressedWhite: undefined } });
    expect([fill(white), fill(black)]).toEqual(['#097', '#306997']);
    piano.releaseKey(61);
    expect(fill(black)).toMatch(/^url\(#/);
    expect(lighting(black)).toBe('inline');
  });

  it('keeps Realistic edge updates local and preserves annotations, geometry and selection when switching skins', () => {
    const piano = mount({
      range: { from: 61, to: 63 }, sizing: { mode: 'fixed' }, skin: 'classic',
      appearance: { pressed: '#097' }, labels: { mode: 'note' },
      overlays: { 62: [{ type: 'badge', text: 'D' }] },
    });
    piano.setPressedKeys([0, 61, 127]);
    const root = svg();
    const original = root.outerHTML;
    const black = root.querySelector('[data-note="61"]')!;
    const label = root.querySelector('[data-layer="labels"] text');
    const overlay = root.querySelector('[data-layer="overlays"] text');
    const bounds = () => Array.from(root.querySelectorAll('[data-note]'), node =>
      ['data-note', 'x', 'y', 'width', 'height'].map(name => node.getAttribute(name)));
    const before = bounds();
    piano.setSkin('realistic');
    expect(svg()).toBe(root);
    expect(bounds()).toEqual(before);
    expect(root.querySelector('[data-layer="labels"] text')).toBe(label);
    expect(root.querySelector('[data-layer="overlays"] text')).toBe(overlay);
    const edge = black.nextElementSibling!;
    const face = edge.nextElementSibling!;
    expect(edge.hasAttribute('data-key-edge')).toBe(true);
    expect(edge.getAttribute('display')).toBe('none');
    expect(face.hasAttribute('data-key-front-face')).toBe(true);
    expect(face.getAttribute('display')).toBe('none');
    const indicator = root.querySelector('[data-pressed-indicator][display="inline"]');
    const observer = new dom.window.MutationObserver(() => {});
    observer.observe(root, { attributes: true, childList: true, subtree: true });
    piano.releaseKey(61);
    expect(edge.getAttribute('display')).toBe('inline');
    expect(observer.takeRecords().map(record => [record.target, record.attributeName]))
      .toEqual([[black, 'fill'], [edge, 'display'], [face, 'transform'], [face, 'display'], [indicator, 'display']]);
    piano.pressKey(61);
    expect(edge.getAttribute('display')).toBe('none');
    expect(black.getAttribute('fill')).toBe('#097');
    const realistic = root.outerHTML;
    expect(() => piano.setOptions({ skin: 'minimal', appearance: { black: 'url(#host)' } }))
      .toThrow(/appearance.black/);
    expect(root.outerHTML).toBe(realistic);
    observer.disconnect();

    piano.setOptions({ appearance: { black: 'transparent' } });
    expect(root.querySelector('linearGradient[id$="-black-edge"]')).toBeNull();
    expect(root.querySelector('linearGradient[id$="-black-front-face"]')).toBeNull();
    expect(root.querySelector('[data-note="63"]')?.getAttribute('fill')).toBe('transparent');
    expect(root.querySelectorAll('[data-key-edge]')).toHaveLength(1);
    expect(root.querySelectorAll('[data-key-front-face]')).toHaveLength(1);
    piano.setOptions({ appearance: { black: undefined } });
    expect(root.outerHTML).toBe(realistic);

    piano.setSkin('classic');
    expect(root.outerHTML).toBe(original);
    expect(piano.getPressedKeys()).toEqual([0, 61, 127]);
  });

  it.each(['horizontal', 'vertical'] as const)(
    'keeps the %s Realistic front faces in static parity through press and release',
    orientation => {
      const options = {
        skin: 'realistic', orientation, range: { from: 60, to: 61 }, sizing: { mode: 'fixed' },
        pressedMode: 'indicator',
      } as const;
      const piano = mount(options);
      const root = svg();
      const [white, black] = root.querySelectorAll('[data-key-front-face]');
      const depth = orientation === 'horizontal' ? 'height' : 'width';
      expect(Number(white.getAttribute(depth))).toBeCloseTo(8);
      expect(Number(black.getAttribute(depth))).toBeCloseTo(7.2);
      const rest = white.getAttribute('transform');
      const paint = root.querySelector('[data-note="60"]')!.getAttribute('fill');
      expect(black.getAttribute('transform')).toBe(rest);
      expect(white.getAttribute('pointer-events')).toBe('none');
      expect(white.getAttribute('aria-hidden')).toBe('true');

      piano.pressKey(60);
      const pressed = white.getAttribute('transform');
      expect(pressed).toMatch(orientation === 'horizontal' ? /^matrix\(1 0 0 0\.3 0 / : /^matrix\(0\.3 0 0 1 /);
      expect(black.getAttribute('transform')).toBe(rest);
      expect(root.querySelector('[data-note="60"]')!.getAttribute('fill')).toBe(paint);
      const idPrefix = root.getAttribute('data-pianorealm-motion')!;
      const markup = PianoKeyboard.renderToSVG({ ...options, pressedKeys: [60], idPrefix });
      const exported = new dom.window.DOMParser().parseFromString(markup, 'image/svg+xml');
      const attributes = (element: Element) => Array.from(element.attributes, ({ name, value }) => [name, value]);
      expect(attributes(exported.querySelector('[data-key-front-face]')!)).toEqual(attributes(white));

      piano.pressKey(61);
      expect(black.getAttribute('transform')).not.toBe(rest);
      piano.releaseKey(60);
      expect(white.getAttribute('transform')).toBe(rest);
      expect(piano.getPressedKeys()).toEqual([61]);
      const style = container.querySelector('style')!;
      expect(style.textContent).toContain('transition: transform 120ms ease-out');
      piano.setOptions({ animation: { enabled: false } });
      expect(style.textContent).toBe('');
    },
  );

  it('reserves Realistic definitions before skin changes and keeps instance references local', () => {
    const options = { range: { from: 61, to: 63 }, sizing: { mode: 'fixed' } } as const;
    const otherHost = dom.window.document.getElementById('other')!;
    const first = mount(options);
    const prefix = svg().getAttribute('data-pianorealm-motion')!;
    const occupied = dom.window.document.createElement('span');
    occupied.id = prefix.replace(/-1$/, '-2') + '-white-front-face';
    container.append(occupied);
    const second = mount(options, otherHost);
    first.setSkin('realistic');
    second.setSkin('realistic');
    const ids = Array.from(dom.window.document.querySelectorAll('[id]'), element => element.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const root of [svg(), svg(otherHost)]) {
      const references = [...root.outerHTML.matchAll(/url\(#([^)]+)\)/g)];
      expect(references.some(([, id]) => id.endsWith('-white-edge'))).toBe(true);
      expect(references.every(([, id]) => root.querySelector(`[id="${id}"]`))).toBe(true);
    }
  });

  it('switches skins in place and keeps key geometry, off-range notes and targeted updates', () => {
    const piano = mount({ range: { from: 61, to: 65 }, orientation: 'vertical', sizing: { mode: 'fixed' } });
    piano.setPressedKeys([0, 61, 62, 127]);
    const root = svg();
    const minimal = root.outerHTML;
    const keys = Array.from(root.querySelectorAll('[data-note]'));
    const circles = Array.from(root.querySelectorAll('circle'));
    const shape = (key: Element) => ['data-note', 'x', 'y', 'width', 'height'].map(name => key.getAttribute(name));
    const bounds = keys.map(shape);
    const viewBox = root.getAttribute('viewBox');

    piano.setSkin('classic');
    expect(svg()).toBe(root);
    expect(root.getAttribute('viewBox')).toBe(viewBox);
    expect(Array.from(root.querySelectorAll('[data-note]')).every((node, index) => node === keys[index])).toBe(true);
    expect(Array.from(root.querySelectorAll('circle')).every((node, index) => node === circles[index])).toBe(true);
    expect(keys.map(shape)).toEqual(bounds);
    expect(visiblePressed(root, '#85502b')).toEqual([61, 62]);
    expect(piano.getPressedKeys()).toEqual([0, 61, 62, 127]);
    const black = root.querySelector('[data-note="61"]')!;
    const white = root.querySelector('[data-note="62"]')!;
    expect(black.getAttribute('fill')).toBe('#85502b');
    expect(white.getAttribute('fill')).toBe('#85502b');

    const observer = new dom.window.MutationObserver(() => {});
    observer.observe(root, { attributes: true, childList: true, subtree: true });
    piano.releaseKey(61);
    expect(black.getAttribute('fill')).toMatch(/^url\(#.*-black-gradient\)$/);
    expect(white.getAttribute('fill')).toBe('#85502b');
    expect(observer.takeRecords().map(record => [record.target, record.attributeName]))
      .toEqual([[black, 'fill'], [circles[keys.indexOf(black)], 'display']]);
    observer.disconnect();

    piano.pressKey(61);
    const classic = root.outerHTML;
    for (let index = 0; index < 3; index++) {
      piano.setSkin('minimal');
      expect(root.outerHTML).toBe(minimal);
      piano.setSkin('classic');
      expect(root.outerHTML).toBe(classic);
    }
    const id = root.querySelector('linearGradient')!.id;
    piano.setRange(126, 127);
    expect(svg().querySelector('linearGradient')?.id).toBe(id);
    expect(visiblePressed(svg(), '#85502b')).toEqual([127]);
  });

  it('validates updates atomically, preserves overrides across selection and resets merged fields', () => {
    const piano = mount({ skin: 'classic', sizing: { mode: 'fixed' }, appearance: { white: '#123' } });
    piano.setPressedKeys([0, 60, 127]);
    const root = svg();
    const markup = root.outerHTML;
    const observer = new dom.window.MutationObserver(() => {});
    observer.observe(root, { attributes: true, childList: true, subtree: true });
    expect(() => piano.setSkin('missing')).toThrow(/Unknown keyboard skin/);
    expect(() => piano.setSkin(undefined as unknown as string)).toThrow(TypeError);
    expect(() => piano.setOptions({
      skin: 'minimal', orientation: 'vertical', appearance: { background: 'transparent', white: 'url(#host)' },
    })).toThrow(/appearance.white/);
    expect(() => piano.setOptions({ container } as KeyboardOptionsPatch)).toThrow(/Unknown configuration field/);
    expect(observer.takeRecords()).toEqual([]);
    observer.disconnect();
    expect(svg()).toBe(root);
    expect(root.outerHTML).toBe(markup);
    expect(piano.getPressedKeys()).toEqual([0, 60, 127]);

    const white = root.querySelector('[data-note="62"]')!;
    piano.setSkin('minimal');
    expect(white.getAttribute('fill')).toBe('#123');
    piano.setSkin('classic');
    const defs = root.querySelector('defs');
    piano.setOptions({ appearance: { strokeWidth: 0, background: 'transparent' } });
    expect(root.querySelector('defs')).toBe(defs);
    expect(white.getAttribute('fill')).toBe('#123');
    expect(white.getAttribute('stroke-width')).toBe('0');
    expect(root.querySelector('rect:not([data-note])')?.getAttribute('fill')).toBe('transparent');
    piano.setOptions({ appearance: { white: undefined } });
    expect(white.getAttribute('fill')).toMatch(/^url\(/);
    expect(white.getAttribute('stroke-width')).toBe('0');
    piano.setOptions({ skin: undefined, appearance: undefined });
    expect(white.getAttribute('fill')).toBe('#fafafa');
    expect(white.getAttribute('stroke-width')).toBe('1');
    expect(root.querySelector('defs')).toBeNull();
  });

  it('isolates registered tokens, definitions and cleanup across mounts and module copies', async () => {
    const stops = [{ offset: 0, color: '#123' }, { offset: 1, color: '#456' }];
    const options = { sizing: { mode: 'fixed' }, range: { from: 61, to: 63 } } as const;
    const warmup = mount({ ...options, skin: 'classic' });
    const collision = dom.window.document.createElement('span');
    collision.id = svg().querySelector('linearGradient')!.id.replace(/-1-white-gradient$/, '-2-white-gradient');
    warmup.destroy();
    container.append(collision);

    const first = mount(options);
    expect(() => first.registerSkin('classic', {})).toThrow(/already registered/);
    expect(() => first.registerSkin('Bad Name', {})).toThrow(TypeError);
    expect(() => first.registerSkin('studio', { white: 'red' })).toThrow(TypeError);
    first.registerSkin('studio', { white: { stops }, blackKeyShadow: 0.4 });
    expect(() => first.registerSkin('studio', {})).toThrow(/already registered/);
    stops[0].color = '#789';
    first.setOptions({ skin: 'studio' });
    const root = svg();
    const id = root.querySelector('linearGradient')!.id;
    expect(id).not.toBe(collision.id);
    expect(root.querySelector('stop')?.getAttribute('stop-color')).toBe('#123');
    expect(root.querySelector('[data-note="62"]')?.getAttribute('fill')).toBe(`url(#${id})`);

    const other = dom.window.document.getElementById('other')!;
    vi.resetModules();
    const { PianoKeyboard: SecondCopy } = await import('../../src/index.js');
    const second = new SecondCopy({ container: other, ...options, skin: 'classic' });
    instances.push(second);
    const otherRoot = svg(other);
    expect(() => second.setSkin('studio')).toThrow(/Unknown keyboard skin/);
    expect(otherRoot.querySelector('linearGradient')!.id).not.toBe(id);
    expect(otherRoot.querySelector('[data-note="62"]')?.getAttribute('fill'))
      .toBe(`url(#${otherRoot.querySelector('linearGradient')!.id})`);

    first.destroy();
    expect(dom.window.document.getElementById(id)).toBeNull();
    expect(svg(other)).toBe(otherRoot);
    for (const call of [() => first.setSkin('classic'), () => first.setOptions({}),
      () => first.registerSkin('studio', {})]) expect(call).toThrow(/destroyed/);
    const remount = mount({ ...options, skin: 'classic' });
    expect(svg().querySelector('linearGradient')?.id).not.toBe(id);
    expect(() => remount.setSkin('studio')).toThrow(/Unknown keyboard skin/);
  });

  it('reuses the observer for skin changes and rolls back a failed sizing-mode switch', () => {
    setContentSize(120, 90);
    const observe = vi.fn();
    const disconnect = vi.fn();
    dom.window.ResizeObserver = class {
      observe = observe;
      disconnect = disconnect;
      unobserve() {}
    };
    const piano = mount();
    const first = svg();
    piano.setSkin('classic');
    piano.setSkin('minimal');
    expect(svg()).toBe(first);
    expect(observe).toHaveBeenCalledOnce();
    expect(disconnect).not.toHaveBeenCalled();
    piano.setOptions({ sizing: { mode: 'fixed', width: 200 } });
    const fixed = svg();
    expect(fixed.getAttribute('width')).toBe('200');
    expect(disconnect).toHaveBeenCalledOnce();

    observe.mockImplementationOnce(() => { throw new Error('observe failed'); });
    expect(() => piano.setOptions({ sizing: undefined, skin: 'classic' })).toThrow('observe failed');
    expect(svg()).toBe(fixed);
    expect(fixed.querySelector('defs')).toBeNull();
    expect(disconnect).toHaveBeenCalledTimes(2);
    piano.setOptions({ sizing: undefined, skin: 'classic' });
    expect(svg().getAttribute('width')).toBe('120');
    expect(svg().querySelectorAll('defs')).toHaveLength(1);
    piano.destroy();
    expect(disconnect).toHaveBeenCalledTimes(3);
    expect(svg()).toBeNull();
  });
});

describe('mounted motion', () => {
  it('scopes motion to a single mount and resolves skin changes and option resets in place', () => {
    const other = dom.window.document.getElementById('other')!;
    const sizing = { mode: 'fixed' } as const;
    const piano = mount({ sizing, range: { from: 61, to: 63 } });
    mount({ sizing, animation: { enabled: true, duration: 90, easing: 'linear' } }, other);
    const root = svg();
    const key = root.querySelector('[data-note="61"]')!;
    const style = container.querySelector('style')!;
    const otherStyle = other.querySelector('style')!;
    const scope = root.getAttribute('data-pianorealm-motion');
    const otherScope = svg(other).getAttribute('data-pianorealm-motion');
    expect(scope).not.toBe(otherScope);
    expect(style.textContent).toContain(`[data-pianorealm-motion="${scope}"] > rect[data-note]`);
    expect(style.textContent).toContain('@media (prefers-reduced-motion: no-preference)');
    expect(style.textContent).toContain('transition: fill 120ms ease-out');
    expect(style.textContent).toContain('transition: opacity 120ms ease-out');
    expect(otherStyle.textContent).toContain('90ms linear');
    expect(otherStyle.textContent).not.toContain(scope);
    expect(typeof dom.window.matchMedia).toBe('undefined');

    piano.pressKey(0);
    piano.pressKey(61);
    piano.releaseKey(61);
    piano.pressKey(61);
    piano.setSkin('classic');
    expect(style.textContent).toContain('160ms ease-in-out');
    piano.setOptions({ animation: { duration: 250, easing: 'ease-in' } });
    expect(style.textContent).toContain('250ms ease-in');
    piano.setOptions({ animation: { enabled: false } });
    piano.setSkin('minimal');
    expect(style.textContent).toBe('');
    piano.setOptions({ animation: { enabled: true } });
    expect(style.textContent).toContain('250ms ease-in');
    piano.setOptions({ animation: { duration: 0 } });
    expect(style.textContent).toBe('');
    piano.setOptions({ animation: undefined });
    expect(style.textContent).toContain('120ms ease-out');
    expect(piano.getPressedKeys()).toEqual([0, 61]);
    expect(svg()).toBe(root);
    expect(root.querySelector('[data-note="61"]')).toBe(key);
    expect(key.getAttribute('fill')).toBe(minimalAppearance.pressed);
    expect(root.querySelectorAll('circle[display="inline"]')).toHaveLength(1);
    piano.destroy();
    expect(container.querySelector('style')).toBeNull();
    expect(otherStyle.textContent).toContain('90ms linear');
  });

  it('leaves the mounted drawing and options intact after an invalid mixed update', () => {
    const piano = mount({ sizing: { mode: 'fixed' }, animation: { duration: 234 } });
    piano.pressKey(61);
    const before = container.innerHTML;
    expect(() => piano.setOptions({
      skin: 'classic', sizing: { width: 200 }, animation: { duration: 1001 },
    })).toThrow(RangeError);
    expect(container.innerHTML).toBe(before);
    expect(piano.getPressedKeys()).toEqual([61]);
    piano.setSkin('classic');
    expect(container.querySelector('style')?.textContent).toContain('234ms ease-in-out');
    expect(svg().getAttribute('width')).toBe('1040');
  });
});

function drawingAttributes(element: Element): [string, string][] {
  return Array.from(element.attributes, ({ name, value }): [string, string] => [name, value])
    .filter(([name]) => name !== 'xmlns' && name !== 'data-pianorealm-motion');
}

describe('static parity', () => {
  it.each([
    { from: 60, to: 71, orientation: 'horizontal' },
    { from: 61, to: 63, orientation: 'vertical' },
    { from: 61, to: 61, orientation: 'vertical' },
  ] as const)('matches the scene and mounted SVG for $from–$to, $orientation', ({ from, to, orientation }) => {
    const options = { range: { from, to }, orientation, sizing: { mode: 'fixed', height: 135 } } as const;
    const piano = mount(options);
    const config = normalizeConfig(options);
    const layout = calculateLayout(config.range, config.orientation, config.sizing);
    const scene = buildScene(config, layout, minimalAppearance);
    const domSvg = svg();
    const staticSvg = new dom.window.DOMParser().parseFromString(
      serializeScene(scene, { width: scene.width, height: 135 }), 'image/svg+xml',
    ).documentElement;

    const attributes = (element: Element) => Object.fromEntries(drawingAttributes(element));
    expect(staticSvg.namespaceURI).toBe(SVG_NS);
    expect(attributes(staticSvg)).toEqual(attributes(domSvg));
    expect(Array.from(staticSvg.children, attributes)).toEqual(Array.from(domSvg.children, attributes));
    expect(domSvg.firstElementChild?.getAttribute('fill')).toBe(minimalAppearance.background);
    expect(notes(staticSvg)).toEqual(layout.keys.map(key => String(key.note)));
    expect(staticSvg.querySelector('[id], style, script, [href], [tabindex]')).toBeNull();
    expect(staticSvg.hasAttribute('data-pianorealm-motion')).toBe(false);
    expect(domSvg.querySelector('[id], style, script, [href], [tabindex]')).toBeNull();

    piano.setPressedKeys([0, 61, 62]);
    const pressedScene = buildScene(config, layout, minimalAppearance, new Set(piano.getPressedKeys()));
    const pressedSvg = new dom.window.DOMParser().parseFromString(
      serializeScene(pressedScene, { width: scene.width, height: 135 }), 'image/svg+xml',
    ).documentElement;
    expect(Array.from(pressedSvg.children, attributes)).toEqual(Array.from(domSvg.children, attributes));
    expect(notes(pressedSvg)).toEqual(notes(staticSvg));
    expect(pressedSvg.querySelectorAll('circle[display="inline"]')).toHaveLength(from === to ? 1 : 2);
  });

  it.each(['horizontal', 'vertical'] as const)('matches Classic and its definitions in %s orientation', orientation => {
    const options = {
      range: { from: 61, to: 63 }, orientation, skin: 'classic',
      sizing: { mode: 'fixed', width: 150, height: 200 },
      appearance: { strokeWidth: 0.5, pressed: '#097' },
    } as const;
    const piano = mount({ ...options, orientation: 'horizontal' });
    piano.setPressedKeys([0, 61, 62, 127]);
    piano.setOrientation(orientation);
    const config = normalizeConfig(options);
    const layout = calculateLayout(config.range, config.orientation, config.sizing);
    const scene = buildScene(config, layout, config.appearance, new Set(piano.getPressedKeys()));
    const viewport = { width: 150, height: 200 };
    const markup = serializeScene(scene, viewport, 'printed');
    const parsed = new dom.window.DOMParser().parseFromString(markup, 'image/svg+xml').documentElement;
    const mounted = svg();
    const prefix = mounted.querySelector('linearGradient')!.id.replace(/-white-gradient$/, '');
    const describe = (element: Element, idPrefix: string): unknown => ({
      name: element.localName,
      namespace: element.namespaceURI,
      attributes: Object.fromEntries(drawingAttributes(element)
        .map(([name, value]) => [name, value.replaceAll(`${idPrefix}-`, 'keyboard-')])),
      children: Array.from(element.children, child => describe(child, idPrefix)),
    });
    expect(describe(parsed, 'printed')).toEqual(describe(mounted, prefix));
    expect(notes(parsed)).toEqual(['62', '61', '63']);
    expect(visiblePressed(parsed, '#097')).toEqual([61, 62]);
    expect(parsed.querySelectorAll('linearGradient')).toHaveLength(2);
    expect(parsed.querySelectorAll('feDropShadow')).toHaveLength(1);
    expect(parsed.querySelector('[data-note="63"]')?.getAttribute('fill')).toBe('url(#printed-black-gradient)');
    expect(parsed.querySelector('[data-note="63"]')?.getAttribute('filter')).toBe('url(#printed-black-shadow)');
    expect(serializeScene(scene, viewport, 'printed')).toBe(markup);
    expect(serializeScene(scene, viewport)).not.toBe(serializeScene(scene, viewport));
    expect(() => serializeScene(scene, viewport, 'bad")')).toThrow(/idPrefix/);
  });

  it('escapes XML attribute values and rejects invalid XML code points', () => {
    const config = normalizeConfig();
    const layout = calculateLayout(config.range, config.orientation, config.sizing);
    const scene = buildScene(config, layout, minimalAppearance);
    const label = '"><script href="evil"> & 🎹\t\r\n';
    // Exercise the root attribute encoding boundary directly.
    const markup = serializeScene({ ...scene, label });
    const root = new dom.window.DOMParser().parseFromString(markup, 'image/svg+xml').documentElement;
    expect(root.getAttribute('aria-label')).toBe(label);
    expect(root.querySelector('script')).toBeNull();
    for (const invalid of ['\u0000', '\uD800', '\uDC00', '\uFFFF']) {
      expect(() => serializeScene({ ...scene, label: invalid })).toThrow(TypeError);
    }
  });
});

describe('visual annotations', () => {
  const range = { from: 60, to: 63 };
  const fixed = { mode: 'fixed' } as const;
  const layer = (name: string) => svg().querySelector(`[data-layer="${name}"]`);
  const markers = () => svg().querySelectorAll('[data-pressed-indicator]');
  const shownMarkers = () => svg().querySelectorAll('[data-pressed-indicator][display="inline"]');

  it('switches modes while retaining all pressed notes and the unrelated layers', () => {
    const piano = mount({ range, sizing: fixed, highlights: { 60: '#fa0' }, labels: { mode: 'note' } });
    const root = svg();
    const white = root.querySelector('[data-note="60"]');
    const black = root.querySelector('[data-note="61"]');
    const highlight = layer('highlights')?.firstElementChild;
    const label = layer('labels')?.firstElementChild;
    piano.setPressedKeys([60, 61, 64]);
    expect(visiblePressed(root)).toEqual([60, 61]);
    expect(shownMarkers()).toHaveLength(2);

    piano.setOptions({ pressedMode: 'color' });
    expect(shownMarkers()).toHaveLength(0);
    expect(visiblePressed(root)).toEqual([60, 61]);
    piano.setOptions({ pressedMode: 'indicator', indicator: { shape: 'square', opacity: 0.6 } });
    expect(visiblePressed(root)).toEqual([]);
    expect(Array.from(shownMarkers(), node => [node.localName, node.getAttribute('fill'), node.getAttribute('opacity')]))
      .toEqual([['rect', '#171717', '0.6'], ['rect', '#ffffff', '0.6']]);
    expect(white?.getAttribute('fill')).toBe(minimalAppearance.white);
    expect(black?.getAttribute('fill')).toBe(minimalAppearance.black);
    expect(layer('highlights')?.firstElementChild).toBe(highlight);
    expect(layer('labels')?.firstElementChild).toBe(label);

    const marker = markers()[0];
    piano.releaseKey(60);
    expect(marker.getAttribute('display')).toBe('none');
    piano.pressKey(60);
    expect(marker.getAttribute('display')).toBe('inline');
    piano.setSkin('classic');
    piano.setOrientation('vertical');
    piano.resize();
    expect(svg()).toBe(root);
    expect(root.querySelector('[data-note="60"]')).toBe(white);
    expect(root.querySelector('[data-note="61"]')).toBe(black);
    expect(markers()[0]).toBe(marker);
    expect(white?.getAttribute('fill')).toMatch(/url\(#.*-white-gradient\)/);
    piano.setRange(62, 64);
    expect(piano.getPressedKeys()).toEqual([60, 61, 64]);
    expect(shownMarkers()).toHaveLength(1);
    piano.setRange(60, 64);
    expect(shownMarkers()).toHaveLength(3);
    piano.clearPressedKeys();
    expect(shownMarkers()).toHaveLength(0);
    piano.setOptions({ pressedMode: undefined, indicator: undefined });
    piano.pressKey(61);
    expect(shownMarkers()[0].localName).toBe('circle');
    expect(visiblePressed(svg(), '#85502b')).toEqual([61]);
  });

  it('replaces maps and preserves unaffected note groups, key nodes and canonical off-range assignments', () => {
    const piano = mount({
      range, sizing: fixed, notation: { octaveOffset: 1 },
      overlays: { Db5: [{ type: 'number', value: 7 }], C5: [{ type: 'circle' }], E5: [{ type: 'badge', text: 'IV' }] },
      labels: { custom: { E5: 'Mi' } },
      highlights: { E5: '#fa0' },
    });
    const root = svg();
    const keys = Array.from(root.querySelectorAll('[data-note]'));
    const overlayFor = (note: number) => layer('overlays')?.querySelector(`[data-decoration-note="${note}"]`);
    const untouched = overlayFor(61);
    expect(overlayFor(64)).toBeNull();
    piano.setOptions({ notation: undefined });
    piano.setSkin('classic');
    piano.setRange(60, 64);
    expect(overlayFor(64)?.textContent).toBe('IV');
    expect(layer('labels')?.textContent).toBe('Mi');
    expect(layer('highlights')?.querySelector('[fill="#fa0"]')).toBeTruthy();
    piano.setRange(60, 63);

    const current = svg();
    const bodies = Array.from(current.querySelectorAll('[data-note]'));
    const oldGroup = overlayFor(61);
    const overlays = [
      { type: 'circle', color: '#098' },
      { type: 'text', text: 'Do' },
      { type: 'number', value: 1 },
      { type: 'badge', text: 2, background: '#abc' },
    ] as const;
    const input = { 61: [{ type: 'number', value: 7 }] as const, C4: [...overlays] };
    piano.setKeyOverlays(input);
    expect(oldGroup).not.toBe(untouched);
    expect(overlayFor(61)).toBe(oldGroup);
    expect(Array.from(overlayFor(60)!.children, node => [node.localName, node.textContent]))
      .toEqual([['circle', ''], ['text', 'Do'], ['text', '1'], ['g', '2']]);
    expect(Array.from(layer('overlays')!.children, node => node.getAttribute('data-decoration-note'))).toEqual(['60', '61']);
    input.C4.length = 0;
    piano.setOrientation('vertical');
    expect(overlayFor(60)?.textContent).toBe('Do12');
    expect(Array.from(current.querySelectorAll('[data-note]')).every((node, index) => node === bodies[index])).toBe(true);
    expect(keys[0]).not.toBe(bodies[0]);

    piano.setKeyOverlays({ 60: [] });
    expect(layer('overlays')).toBeNull();
    expect(svg().querySelectorAll('clipPath')).toHaveLength(0);
    piano.setKeyOverlays({ 62: [{ type: 'circle' }] });
    piano.setKeyOverlays({});
    expect(layer('overlays')).toBeNull();
    expect(() => piano.setKeyOverlays(undefined as never)).toThrow(TypeError);
  });

  it('reserves clip IDs against existing host IDs before decorations are enabled', () => {
    const warmup = mount({ range, sizing: fixed, labels: { custom: { 60: 'Do' } } });
    const clip = svg().querySelector('clipPath')!;
    const collision = dom.window.document.createElement('span');
    collision.id = clip.id.replace(/-1-key-clip-60$/, '-2-key-clip-60');
    warmup.destroy();
    container.appendChild(collision);
    const piano = mount({ range, sizing: fixed });
    piano.setKeyOverlays({ 60: [{ type: 'circle' }] });
    const active = svg().querySelector('clipPath')!;
    expect(active.id).not.toBe(collision.id);
    expect(layer('overlays')?.querySelector('g[clip-path]')?.getAttribute('clip-path')).toBe(`url(#${active.id})`);
    expect(dom.window.document.getElementById(collision.id)).toBe(collision);
  });

  it('keeps clip definitions isolated across mounts and rejects mixed invalid updates without DOM writes', () => {
    const options = { range, sizing: fixed, overlays: { 60: [{ type: 'circle' }] } } as const;
    const piano = mount(options);
    const other = dom.window.document.getElementById('other')!;
    mount(options, other);
    const firstClip = svg().querySelector('clipPath')!.id;
    const otherClip = svg(other).querySelector('clipPath')!.id;
    expect(firstClip).not.toBe(otherClip);
    expect(layer('overlays')?.firstElementChild?.getAttribute('clip-path')).toBe(`url(#${firstClip})`);
    const otherMarkup = other.innerHTML;
    piano.setPressedKeys([60, 63]);
    const before = container.innerHTML;
    const observer = new dom.window.MutationObserver(() => {});
    observer.observe(container, { childList: true, subtree: true, attributes: true });
    expect(() => piano.setOptions({
      range: { from: 62, to: 63 }, notation: { octaveOffset: 1 }, skin: 'classic',
      labels: { custom: { C5: 'ok' } },
      overlays: { C5: [{ type: 'circle' }], D5: [{ type: 'text', text: '\uFFFF' }] },
    })).toThrow(TypeError);
    expect(() => piano.setKeyOverlays({ 'B#3': [], 60: [] })).toThrow(RangeError);
    expect(observer.takeRecords()).toEqual([]);
    observer.disconnect();
    expect(container.innerHTML).toBe(before);
    expect(piano.getPressedKeys()).toEqual([60, 63]);
    piano.destroy();
    expect(container.querySelector('svg, style')).toBeNull();
    expect(other.innerHTML).toBe(otherMarkup);
    expect(() => piano.setKeyOverlays({})).toThrow(/destroyed/);
    mount({ range, sizing: fixed });
    expect(layer('overlays')).toBeNull();
  });

  it.each(['horizontal', 'vertical'] as const)('matches parsed static layers, text and clips in %s orientation', orientation => {
    const text = '<&"🎹\r';
    const options = {
      range: { from: 61, to: 63 }, orientation, sizing: { ...fixed, whiteKeyWidth: 34 },
      skin: 'classic', appearance: { pressed: '#241a52' },
      pressedMode: 'both', indicator: { shape: 'square', opacity: 0.8, stroke: '#fff' },
      labels: { mode: 'note', custom: { 62: text } },
      highlights: { 62: '#fa0' },
      overlays: { 62: [{ type: 'circle', depth: 0, pitch: 1 }, { type: 'badge', text: 4 }], 63: [{ type: 'number', value: 2 }] },
    } as const;
    const piano = mount({ ...options, orientation: 'horizontal', overlays: undefined });
    piano.setPressedKeys([61, 62, 127]);
    piano.setKeyOverlays(options.overlays);
    piano.setOrientation(orientation);
    const markup = PianoKeyboard.renderToSVG({ ...options, pressedKeys: ['C#4', 'D4', 127], idPrefix: 'printed' });
    const parsed = new dom.window.DOMParser().parseFromString(markup, 'image/svg+xml').documentElement;
    const prefix = svg().getAttribute('data-pianorealm-motion')!;
    const describe = (element: Element, idPrefix: string): unknown => ({
      name: element.localName,
      attributes: Object.fromEntries(drawingAttributes(element)
        .map(([name, value]) => [name, value.replaceAll(`${idPrefix}-`, 'keyboard-')])),
      children: element.children.length
        ? Array.from(element.children, child => describe(child, idPrefix))
        : element.textContent,
    });
    expect(describe(parsed, 'printed')).toEqual(describe(svg(), prefix));
    expect(parsed.querySelector('[data-layer="labels"] [data-decoration-note="62"]')?.textContent).toBe(text);
    const layers = Array.from(parsed.children, node => node.getAttribute('data-layer')
      ?? (node.hasAttribute('data-pressed-indicator') ? 'indicator' : node.localName));
    expect(layers).toEqual(['defs', 'rect', 'rect', 'rect', 'rect', 'highlights', 'labels',
      'indicator', 'indicator', 'indicator', 'overlays']);
    expect(parsed.getAttribute('role')).toBe('img');
    expect(parsed.getAttribute('aria-label')).toMatch(/piano keyboard, C#4 to D#4/);
    expect(parsed.querySelector('[data-layer]:not([aria-hidden="true"]), [data-pressed-indicator]:not([aria-hidden="true"])'))
      .toBeNull();
    expect(parsed.querySelector('script, style, [onload], [href], [tabindex]')).toBeNull();
    const css = container.querySelector('style')?.textContent;
    expect(css).toContain('@media (prefers-reduced-motion: no-preference)');
    expect(css).toContain('> [data-pressed-indicator]');
  });
});

describe('visualization events', () => {
  it('delivers frozen committed snapshots in transaction order and preserves off-range pressed notes', () => {
    const errors = vi.fn();
    const piano = mount({
      range: { from: 60, to: 62 }, sizing: { mode: 'fixed' }, onCallbackError: errors,
    });
    const log: unknown[] = [];
    const pressed: KeyboardEventMap['pressedKeysChanged'][] = [];
    piano.on('pressedKeysChanged', notes => {
      const root = svg();
      expect(visiblePressed(root)).toEqual([60]);
      expect(piano.getPressedKeys()).toEqual(notes);
      expect(Object.isFrozen(notes)).toBe(true);
      pressed.push(notes);
    });
    const root = svg();
    piano.setPressedKeys([127, 60, 'C4']);
    expect(svg()).toBe(root);
    expect(pressed).toEqual([[60, 127]]);

    let committedRange: KeyboardEventMap['rangeChanged'] | undefined;
    piano.on('rangeChanged', range => {
      committedRange = range;
      expect(Object.isFrozen(range)).toBe(true);
      expect(svg().getAttribute('viewBox')).toBe('0 0 100 32');
      expect(svg().getAttribute('height')).toBe('32');
      expect(piano.getPressedKeys()).toEqual([60, 127]);
      log.push(['range', range]);
    });
    piano.on('orientationChanged', value => log.push(['orientation', value]));
    piano.on('skinChanged', value => log.push(['skin', value]));
    piano.on('resized', value => {
      expect(Object.isFrozen(value)).toBe(true);
      log.push(['viewport', value]);
    });
    piano.setOptions({ range: { from: 61, to: 63 }, orientation: 'vertical', skin: 'classic' });
    expect(log).toEqual([
      ['range', { from: 61, to: 63 }],
      ['orientation', 'vertical'],
      ['skin', 'classic'],
      ['viewport', { width: 100, height: 32 }],
    ]);
    expect(committedRange).toEqual({ from: 61, to: 63 });
    expect(errors).not.toHaveBeenCalled();
    expect(pressed).toEqual([[60, 127]]);
  });

  it('skips no-ops, rejected changes and drawing replacements with the same viewport', () => {
    const piano = mount({
      range: { from: 60, to: 62 }, sizing: { mode: 'fixed', width: 200, height: 100 },
    });
    const pressed = vi.fn();
    const range = vi.fn();
    const orientation = vi.fn();
    const skin = vi.fn();
    const resized = vi.fn();
    piano.on('pressedKeysChanged', pressed);
    piano.on('rangeChanged', range);
    piano.on('orientationChanged', orientation);
    piano.on('skinChanged', skin);
    piano.on('resized', resized);
    expect(() => piano.on('toString' as keyof KeyboardEventMap, vi.fn())).toThrow(TypeError);
    expect(() => piano.on('resized', null as never)).toThrow(TypeError);
    expect(() => mount({ onCallbackError: 1 as never })).toThrow(TypeError);
    piano.pressKey(60);
    piano.pressKey('C4');
    piano.setPressedKeys([60, 'B#3']);
    piano.releaseKey(61);
    expect(() => piano.setPressedKeys([61, 128])).toThrow(RangeError);
    expect(() => piano.setOptions({ skin: 'classic', range: { from: 62, to: 60 } })).toThrow(RangeError);
    expect(() => piano.setSkin('missing')).toThrow(TypeError);
    piano.setSkin('minimal');
    piano.registerSkin('blue', { pressed: '#0088ff' });
    piano.setOptions({ appearance: { pressed: '#0000ff' } });
    piano.setRange('C4', 'D4');
    piano.setOrientation('horizontal');
    piano.resize();
    expect(pressed.mock.calls).toEqual([[[60]]]);
    expect(range).not.toHaveBeenCalled();
    expect(orientation).not.toHaveBeenCalled();
    expect(skin).not.toHaveBeenCalled();
    const root = svg();
    piano.setRange(61, 63);
    expect(svg()).not.toBe(root);
    expect(svg().getAttribute('width')).toBe('200');
    expect(range.mock.calls).toEqual([[{ from: 61, to: 63 }]]);
    expect(resized).not.toHaveBeenCalled();
    piano.releaseKey(60);
    piano.clearPressedKeys();
    expect(pressed.mock.calls).toEqual([[[60]], [[]]]);
  });

  it('applies subscription changes at the next event and guards reentrant writes in delivery and reporting', () => {
    const log: string[] = [];
    const listenerError = new Error('listener');
    const reporter = vi.fn(function (this: unknown, error: unknown) {
      expect(this).toBeUndefined();
      expect(() => piano.pressKey(61)).toThrow(/during event delivery/);
      log.push('reported');
      throw error;
    });
    const piano = mount({ sizing: { mode: 'fixed' }, onCallbackError: reporter });
    const other = mount({}, dom.window.document.getElementById('other')!);
    const otherListener = vi.fn();
    other.on('pressedKeysChanged', otherListener);
    const first = piano.on('pressedKeysChanged', () => {
      first();
      second();
      piano.on('pressedKeysChanged', () => log.push('new'));
      expect(piano.getPressedKeys()).toEqual([60]);
      expect(() => piano.setOrientation('vertical')).toThrow(/during event delivery/);
      expect(() => piano.resize()).toThrow(/during event delivery/);
      expect(() => piano.use(() => {})).toThrow(/during event delivery/);
      expect(() => piano.destroy()).toThrow(/during event delivery/);
      log.push('first');
      throw listenerError;
    });
    const second = piano.on('pressedKeysChanged', () => log.push('second'));
    piano.on('pressedKeysChanged', () => log.push('third'));
    piano.pressKey(60);
    first();
    second();
    piano.releaseKey(60);
    expect(log).toEqual(['first', 'reported', 'second', 'third', 'third', 'new']);
    expect(reporter.mock.calls).toEqual([[listenerError]]);
    expect(otherListener).not.toHaveBeenCalled();
  });

  it('uses the host console when no reporter is supplied and continues delivery', () => {
    const log = vi.spyOn(dom.window.console, 'error').mockImplementation(() => {});
    const piano = mount();
    const error = new Error('listener failure');
    piano.on('pressedKeysChanged', () => { throw error; });
    const next = vi.fn();
    piano.on('pressedKeysChanged', next);
    piano.pressKey(60);
    expect(log).toHaveBeenCalledExactlyOnceWith(error);
    expect(next).toHaveBeenCalledExactlyOnceWith([60]);
  });

  it('uses a fresh subscription snapshot for each event of a configuration transaction', () => {
    const piano = mount({ sizing: { mode: 'fixed' } });
    const removed = vi.fn();
    const added = vi.fn();
    const unsubscribe = piano.on('orientationChanged', removed);
    piano.on('rangeChanged', () => {
      unsubscribe();
      piano.on('orientationChanged', added);
    });
    piano.setOptions({ range: { from: 61, to: 63 }, orientation: 'vertical' });
    expect(removed).not.toHaveBeenCalled();
    expect(added).toHaveBeenCalledExactlyOnceWith('vertical');
  });

  it('reports only effective observer and explicit resize changes, including unavailability', () => {
    let notify!: () => void;
    const disconnect = vi.fn();
    const frames: FrameRequestCallback[] = [];
    dom.window.requestAnimationFrame = vi.fn(callback => frames.push(callback));
    dom.window.cancelAnimationFrame = vi.fn();
    dom.window.ResizeObserver = class {
      constructor(callback: () => void) { notify = callback; }
      observe() {}
      disconnect = disconnect;
    };
    const piano = mount();
    const listener = vi.fn();
    piano.on('resized', listener);
    expect(svg()).toBeNull();
    setContentSize(100, 100);
    notify();
    notify();
    expect(frames).toHaveLength(1);
    expect(listener).not.toHaveBeenCalled();
    frames[0](0);
    setContentSize(100.0000001, 100);
    piano.resize();
    piano.setRange(61, 63);
    expect(svg().getAttribute('width')).toBe('100');
    setContentSize(0, 100);
    piano.resize();
    expect(svg()).toBeNull();
    piano.resize();
    setContentSize(120, 80);
    notify();
    frames[1](0);
    expect(listener.mock.calls).toEqual([[{ width: 100, height: 100 }], [null], [{ width: 120, height: 80 }]]);
    notify();
    piano.destroy();
    frames[2](0);
    notify();
    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledTimes(3);
  });
});

describe('public Front perspective view', () => {
  it('switches views atomically and renders the same projected decorated SVG live and static', () => {
    const options = {
      skin: 'realistic', range: { from: 60, to: 71 }, sizing: { mode: 'fixed' },
      labels: { mode: 'note' }, highlights: { 64: '#550000' },
      overlays: { 66: [{ type: 'badge', text: 'F♯' }] },
    } as const;
    const piano = mount(options);
    piano.setPressedKeys([64, 66, 108]);
    const top = svg();
    piano.setView('front-perspective');
    const front = svg();
    expect(front).not.toBe(top);
    expect(front.getAttribute('viewBox')).toBe('0 0 140 58');
    expect(front.getAttribute('height')).toBe('58');
    expect(front.querySelector('clipPath polygon')).not.toBeNull();
    expect(front.querySelector('[data-layer="labels"] text')?.getAttribute('transform')).toMatch(/^translate/);
    expect(front.querySelector('[data-layer="overlays"] g g')?.getAttribute('transform')).toMatch(/^translate/);
    expect(front.querySelector('[data-layer="highlights"] polygon')).not.toBeNull();
    const prefix = front.getAttribute('data-pianorealm-motion')!;
    const xml = PianoKeyboard.renderToSVG({ ...options, view: 'front-perspective', pressedKeys: [64, 66, 108], idPrefix: prefix });
    const parse = (markup: string) => new dom.window.DOMParser().parseFromString(markup, 'image/svg+xml').documentElement;
    const live = front.outerHTML.replace(/ data-pianorealm-motion="[^"]*"/, '');
    expect(parse(live.replace('<svg ', `<svg xmlns="${SVG_NS}" `)).isEqualNode(parse(xml))).toBe(true);
    expect(() => piano.setOrientation('vertical')).toThrow(/horizontal/);
    expect(() => piano.setSkin('classic')).toThrow(/Realistic/);
    expect(svg()).toBe(front);
    expect(piano.getPressedKeys()).toEqual([64, 66, 108]);
    piano.setOptions({ view: undefined, orientation: 'vertical', skin: 'classic' });
    expect(svg().querySelector('rect[data-note]')).not.toBeNull();
    expect(piano.getPressedKeys()).toEqual([64, 66, 108]);
    expect(() => PianoKeyboard.renderToSVG({ view: 'front-perspective' })).toThrow(/Realistic/);
  });

  it('retargets a projected face from its displayed depth and settles when motion is disabled', () => {
    const preference = { matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    let now = 0;
    let frame: FrameRequestCallback | undefined;
    Object.defineProperties(dom.window, {
      matchMedia: { value: () => preference },
      requestAnimationFrame: { value: (callback: FrameRequestCallback) => { frame = callback; return 1; } },
      cancelAnimationFrame: { value: () => { frame = undefined; } },
    });
    vi.spyOn(dom.window.performance, 'now').mockImplementation(() => now);
    const piano = mount({
      skin: 'realistic', view: 'front-perspective', sizing: { mode: 'fixed' },
      range: { from: 64, to: 66 }, animation: { duration: 100, easing: 'linear' },
    });
    const face = svg().querySelector('[data-note="64"]')!.nextElementSibling!.nextElementSibling!;
    const rest = face.getAttribute('points');
    piano.pressKey(64);
    frame!(now = 50);
    const midway = face.getAttribute('points');
    expect(midway).not.toBe(rest);
    piano.releaseKey(64);
    expect(face.getAttribute('points')).toBe(midway);
    frame!(now = 150);
    expect(face.getAttribute('points')).toBe(rest);
    piano.pressKey(64);
    piano.setOptions({ animation: { enabled: false } });
    expect(frame).toBeUndefined();
    expect(face.getAttribute('points')).not.toBe(midway);
    piano.destroy();
    expect(preference.removeEventListener).toHaveBeenCalledOnce();
  });
});

describe('public hit testing', () => {
  function screenTransform({ a = 1, b = 0, c = 0, d = 1, e = 0, f = 0 } = {}): void {
    Object.defineProperties(svg(), {
      getClientRects: { configurable: true, value: () => ({ length: 1 }) },
      getScreenCTM: {
        configurable: true,
        value: () => {
          const det = a * d - b * c;
          return {
            inverse: () => ({
              a: d / det, b: -b / det, c: -c / det, d: a / det,
              e: (c * f - d * e) / det, f: (b * e - a * f) / det,
            }),
          };
        },
      },
    });
  }

  it('undoes the screen and camera transforms and keeps projected hits stable during presses', () => {
    const piano = mount({
      view: 'front-perspective', skin: 'realistic', range: { from: 60, to: 71 }, sizing: { mode: 'fixed' },
    });
    const camera = createFrontProjection(140, 100);
    screenTransform({ a: 2, d: 2, e: 80, f: 20 });
    const hit = (x: number, y: number) => {
      const point = camera.point(x, y);
      return piano.getNoteAtPoint(point.x * 2 + 80, point.y * 2 + 20);
    };
    expect(hit(20, 30)).toBe(61);
    expect(hit(20, 80)).toBe(62);
    expect(hit(19, 80)).toBe(60);
    expect(hit(26, 30)).toBe(62);
    expect(hit(20, 60)).toBe(62);
    expect(hit(20, 59.999)).toBe(61);
    expect(piano.getNoteAtPoint(80, 20)).toBeNull();
    expect(hit(70, 100)).toBeNull();
    piano.pressKey(61);
    expect(hit(20, 30)).toBe(61);
    screenTransform({ a: 0 });
    expect(piano.getNoteAtPoint(120, 40)).toBeNull();
  });

  it('maps scaled and offset viewport points to black endpoints, white keys and half-open bounds', () => {
    const piano = mount({ range: { from: 61, to: 63 }, sizing: { mode: 'fixed', width: 200, height: 200 } });
    screenTransform({ a: 2, d: 2, e: 80, f: 20 });
    expect(piano.getNoteAtPoint(94, 40)).toBe(61);
    expect(piano.getNoteAtPoint(94, 140)).toBe(62);
    expect(piano.getNoteAtPoint(104, 40)).toBe(62);
    expect(piano.getNoteAtPoint(120, 20)).toBe(63);
    expect(piano.getNoteAtPoint(80, 20)).toBe(61);
    expect(piano.getNoteAtPoint(80, 140)).toBeNull();
    expect(piano.getNoteAtPoint(144, 40)).toBeNull();
    expect(piano.getNoteAtPoint(94, 220)).toBeNull();
    expect(piano.getNoteAtPoint(50, 40)).toBeNull();
    expect(piano.getPressedKeys()).toEqual([]);
    piano.setKeyOverlays({ 61: [{ type: 'text', text: 'annotation' }] });
    for (const skin of ['classic', 'realistic', 'modern', 'neon', 'dark', 'high-contrast']) {
      piano.setSkin(skin);
      expect(piano.getNoteAtPoint(94, 40)).toBe(61);
      expect(piano.getNoteAtPoint(94, 140)).toBe(62);
      expect(piano.getNoteAtPoint(80, 140)).toBeNull();
    }
  });

  it('uses current layout and screen transform after orientation, sizing and range changes', () => {
    setContentSize(100, 100);
    const piano = mount({ range: { from: 61, to: 63 } });
    screenTransform({ e: 34 });
    expect(piano.getNoteAtPoint(41, 10)).toBe(61);
    piano.setOrientation('vertical');
    screenTransform({ f: 34 });
    expect(piano.getNoteAtPoint(10, 60)).toBe(61);
    expect(piano.getNoteAtPoint(10, 40)).toBe(63);
    expect(piano.getNoteAtPoint(70, 50)).toBe(62);
    setContentSize(200, 200);
    piano.resize();
    screenTransform({ a: 2, d: 2, f: 68 });
    expect(piano.getNoteAtPoint(20, 120)).toBe(61);
    expect(piano.getNoteAtPoint(20, 80)).toBe(63);
    piano.setRange(63, 63);
    screenTransform();
    expect(piano.getNoteAtPoint(0, 0)).toBe(63);
    expect(piano.getNoteAtPoint(60, 0)).toBeNull();
    piano.setRange(62, 62);
    screenTransform();
    expect(piano.getNoteAtPoint(90, 10)).toBe(62);
    expect(piano.getNoteAtPoint(90, 20)).toBeNull();
  });

  it('handles affine transforms, unavailable layout, invalid coordinates and destruction', () => {
    const piano = mount({ range: { from: 60, to: 60 }, sizing: { mode: 'fixed' } });
    expect(piano.getNoteAtPoint(0, 0)).toBeNull();
    expect(() => piano.getNoteAtPoint('0' as never, 0)).toThrow(TypeError);
    expect(() => piano.getNoteAtPoint(0, Infinity)).toThrow(RangeError);
    expect(() => piano.getNoteAtPoint(NaN, 0)).toThrow(RangeError);
    screenTransform({ a: 0, b: 1, c: -1, d: 0, e: 50, f: -20 });
    expect(piano.getNoteAtPoint(10, -10)).toBe(60);
    svg().style.visibility = 'hidden';
    expect(piano.getNoteAtPoint(10, -10)).toBeNull();
    svg().style.visibility = '';
    screenTransform({ a: 0 });
    expect(piano.getNoteAtPoint(10, 10)).toBeNull();
    screenTransform();
    container.remove();
    expect(piano.getNoteAtPoint(10, 10)).toBeNull();
    piano.destroy();
    expect(() => piano.getNoteAtPoint(10, 10)).toThrow(/destroyed/);
  });
});

describe('visualization extensions', () => {
  it('installs through public APIs and disposes subscriptions individually and per instance', () => {
    const piano = mount({ sizing: { mode: 'fixed' } });
    const other = mount({}, dom.window.document.getElementById('other')!);
    const listener = vi.fn();
    const cleanup = vi.fn();
    const extension: KeyboardExtension = keyboard => {
      const unsubscribe = keyboard.on('pressedKeysChanged', listener);
      return () => { unsubscribe(); cleanup(); };
    };
    piano.use(keyboard => {
      keyboard.registerSkin('extension-skin', { white: '#eeeeee' });
      keyboard.setSkin('extension-skin');
      keyboard.setKeyOverlays({ 60: [{ type: 'text', text: 'Example' }] });
    });
    expect(svg().textContent).toContain('Example');
    expect(svg().querySelector('[data-note="60"]')?.getAttribute('fill')).toBe('#eeeeee');
    const remove = piano.use(extension);
    piano.use(extension);
    other.use(extension);
    piano.pressKey(60);
    expect(listener).toHaveBeenCalledTimes(2);
    remove();
    remove();
    piano.pressKey(62);
    expect(listener).toHaveBeenCalledTimes(3);
    expect(cleanup).toHaveBeenCalledTimes(1);
    piano.destroy();
    expect(cleanup).toHaveBeenCalledTimes(2);
    other.pressKey(60);
    expect(listener).toHaveBeenCalledTimes(4);
    other.destroy();
    expect(cleanup).toHaveBeenCalledTimes(3);
  });

  it('lets failed setup release its own partial resources and leaves the keyboard usable', () => {
    const piano = mount();
    const listener = vi.fn();
    const cleanup = vi.fn();
    const failure = new Error('setup failed');
    expect(() => piano.use(keyboard => {
      const unsubscribe = keyboard.on('pressedKeysChanged', listener);
      try {
        throw failure;
      } catch (error) {
        unsubscribe();
        cleanup();
        throw error;
      }
    })).toThrow(failure);
    expect(() => piano.use({} as never)).toThrow(TypeError);
    expect(() => piano.use(() => ({}) as never)).toThrow(TypeError);
    piano.pressKey(60);
    expect(listener).not.toHaveBeenCalled();
    const remove = piano.use(() => cleanup);
    remove();
    const reinstall = piano.use(() => cleanup);
    piano.destroy();
    reinstall();
    expect(cleanup).toHaveBeenCalledTimes(3);
    expect(() => piano.use(() => {})).toThrow(/destroyed/);
    expect(() => piano.on('destroyed', listener)).toThrow(/destroyed/);
  });

  it('allows removal during delivery and applies subscription changes to the next event', () => {
    const piano = mount();
    const listener = vi.fn();
    piano.on('pressedKeysChanged', () => remove());
    const remove = piano.use(keyboard => keyboard.on('pressedKeysChanged', listener));
    piano.pressKey(60);
    piano.releaseKey(60);
    expect(listener).toHaveBeenCalledExactlyOnceWith([60]);
  });

  it('cleans up if setup destroys the instance before returning its disposer', () => {
    const piano = mount();
    const cleanup = vi.fn();
    const remove = piano.use(keyboard => {
      keyboard.destroy();
      return cleanup;
    });
    remove();
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it('stops observation, cleans up in reverse order and delivers the teardown-start snapshot once', () => {
    const order: string[] = [];
    const failure = new Error('cleanup failed');
    const reporter = vi.fn(() => {
      order.push('report');
      throw new Error('reporting failed');
    });
    dom.window.ResizeObserver = class {
      observe() {}
      disconnect() { order.push('disconnect'); }
    };
    setContentSize(100, 100);
    const piano = mount({ onCallbackError: reporter });
    const first = vi.fn(() => order.push('first cleanup'));
    const removeFirst = piano.use(() => first);
    const unsubscribe = piano.on('destroyed', value => {
      expect(value).toBeUndefined();
      expect(svg()).toBeNull();
      expect(() => piano.getPressedKeys()).toThrow(/destroyed/);
      expect(() => piano.destroy()).toThrow(/during event delivery/);
      expect(() => piano.on('destroyed', vi.fn())).toThrow(/destroyed/);
      order.push('destroyed');
    });
    const removeSecond = piano.use(() => () => {
      expect(svg()).toBeTruthy();
      expect(() => piano.getPressedKeys()).toThrow(/destroyed/);
      unsubscribe();
      order.push('second cleanup');
      throw failure;
    });
    piano.on('destroyed', () => order.push('last listener'));
    piano.destroy();
    removeSecond();
    removeFirst();
    unsubscribe();
    piano.destroy();
    expect(order).toEqual(['disconnect', 'second cleanup', 'report', 'first cleanup', 'destroyed', 'last listener']);
    expect(reporter.mock.calls).toEqual([[failure]]);
    const replacement = new PianoKeyboard({ container, sizing: { mode: 'fixed' } });
    replacement.destroy();
  });
});

function contrastRatio(a: string, b: string): number {
  const luminance = (hex: string) => {
    const rgb = [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16) / 255)
      .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  const values = [luminance(a) + 0.05, luminance(b) + 0.05];
  return Math.max(...values) / Math.min(...values);
}

describe('release appearance and accessibility', () => {
  it.each(['minimal', 'classic', 'realistic', 'modern', 'neon', 'dark', 'high-contrast'] as const)(
    'keeps both renderers in parity for %s in both orientations and every pressed mode',
    skin => {
      const options = {
        range: { from: 'F#3', to: 'D#4' },
        sizing: { mode: 'fixed', width: 120, height: 95 },
        labels: { mode: 'note' },
        highlights: { C4: '#fea' },
        overlays: { C4: [{ type: 'text', text: 'Do' }, { type: 'circle' }] },
      } as const;
      const piano = mount(options);
      piano.setPressedKeys(['F#3', 'C4']);
      const root = svg();
      const body = root.querySelector('[data-note="60"]');
      piano.setSkin(skin);
      expect(root.querySelector('[data-note="60"]')).toBe(body);
      expect(piano.getPressedKeys()).toEqual([54, 60]);
      expect(() => piano.registerSkin(skin, {})).toThrow(/already registered/);
      const colors = (note: number) => {
        const fill = root.querySelector(`[data-note="${note}"]`)!.getAttribute('fill')!;
        const gradient = /^url\(#(.+)\)$/.exec(fill);
        return gradient
          ? Array.from(root.querySelectorAll(`[id="${gradient[1]}"] stop`), stop => stop.getAttribute('stop-color')!)
          : [fill];
      };
      for (const color of colors(55)) expect(contrastRatio('#151515', color)).toBeGreaterThanOrEqual(4.5);
      for (const color of colors(56)) expect(contrastRatio('#ffffff', color)).toBeGreaterThanOrEqual(4.5);
      for (const color of [54, 60].flatMap(colors)) expect(contrastRatio('#ffffff', color)).toBeGreaterThanOrEqual(4.5);
      for (const orientation of ['horizontal', 'vertical'] as const) {
        piano.setOrientation(orientation);
        for (const pressedMode of ['both', 'indicator', 'color'] as const) {
          piano.setOptions({ pressedMode });
          const liveRoot = svg();
          const prefix = liveRoot.getAttribute('data-pianorealm-motion')!;
          const liveMarkup = liveRoot.outerHTML
            .replace(/ data-pianorealm-motion="[^"]*"/, '')
            .replaceAll(prefix + '-', 'test-');
          const staticSvg = PianoKeyboard.renderToSVG({
            ...options, skin, orientation, pressedMode, idPrefix: 'test', pressedKeys: ['F#3', 'C4'],
          });
          const parser = new dom.window.DOMParser();
          const toXml = (markup: string) => parser.parseFromString(markup, 'image/svg+xml').documentElement;
          const expected = toXml(staticSvg);
          const live = toXml(liveMarkup.replace('<svg ', `<svg xmlns="${SVG_NS}" `));
          expect(live.isEqualNode(expected)).toBe(true);
          expect(liveRoot.querySelectorAll('[data-pressed-indicator][display="inline"]')).toHaveLength(
            pressedMode === 'color' ? 0 : 2,
          );
        }
      }
    },
  );

  it('uses scoped literal descriptions and supports reversible decorative mode', () => {
    const text = 'C & E <G>';
    const options = { sizing: { mode: 'fixed' }, accessibility: { label: 'Chord', description: text } } as const;
    const piano = mount(options);
    mount(options, dom.window.document.getElementById('other')!);
    const root = svg();
    const desc = root.querySelector('desc')!;
    expect(desc.textContent).toBe(text);
    expect(root.getAttribute('aria-describedby')).toBe(desc.id);
    expect(svg(dom.window.document.getElementById('other')!).querySelector('desc')!.id).not.toBe(desc.id);

    const output = PianoKeyboard.renderToSVG({ ...options, idPrefix: 'chord' });
    expect(output).toContain('aria-describedby="chord-description"');
    expect(output).toContain('<desc id="chord-description">C &amp; E &lt;G&gt;</desc>');
    expect(() => piano.setOptions({ accessibility: { label: 'Changed', description: '\u0000' } })).toThrow(/XML/);
    expect(root.getAttribute('aria-label')).toBe('Chord');

    piano.setOptions({ accessibility: { decorative: true } });
    expect(root.getAttribute('aria-hidden')).toBe('true');
    expect(root.hasAttribute('role')).toBe(false);
    expect(root.hasAttribute('aria-describedby')).toBe(false);
    expect(root.querySelector('desc')).toBeNull();
    expect(PianoKeyboard.renderToSVG({ accessibility: { decorative: true, description: text } })).not.toContain('<desc');
    piano.setOptions({ accessibility: { decorative: false, label: undefined } });
    expect(root.getAttribute('aria-label')).toBe('Horizontal piano keyboard, A0 to C8');
    expect(root.querySelector('desc')!.id).toBe(desc.id);
  });
});
