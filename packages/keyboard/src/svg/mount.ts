import type { ResolvedAnimation } from '../config/animation.js';
import { mountIvoryDisplay } from '../ivory/display.js';
import { keyPresentation } from '../scene/build-scene.js';
import type { KeyboardScene } from '../scene/build-scene.js';
import type { Viewport } from './attributes.js';
import { fixedViewport } from './attributes.js';
import { buildSvg, sizeSvg, updateKeyPresentation, updateSvg } from './dom-renderer.js';
import { reserveLivePrefix } from './identifiers.js';
import { measureContainer } from './measure.js';
import { scopeMotion, updateMotion } from './motion.js';
import { FrontMotion } from './front-motion.js';
import { IvoryMotion } from './ivory-motion.js';

interface MountSizing {
  readonly mode: 'container' | 'fixed';
  readonly width?: number;
  readonly height?: number;
}

// Share ownership across copies of the library, even if the host is adopted into another document.
const mountOwner = Symbol.for('@pianorealm/keyboard/mount-owner');

// Skip floating-point noise without rounding away real, even tiny, positive sizes.
function sameViewport(a: Viewport, b: Viewport | null, mode: MountSizing['mode']): boolean {
  if (!b) return false;
  if (mode === 'fixed') return a.width === b.width && a.height === b.height;
  return Math.abs(a.width - b.width) < 1e-6 && Math.abs(a.height - b.height) < 1e-6;
}

export function validateContainer(container: HTMLElement): void {
  const ElementClass = container?.ownerDocument?.defaultView?.HTMLElement
    ?? (typeof HTMLElement === 'undefined' ? undefined : HTMLElement);
  if (!ElementClass || !(container instanceof ElementClass)) {
    throw new TypeError('Keyboard container must be an HTML element');
  }
}

export class MountedSvg {
  readonly #container: HTMLElement;
  #sizing: MountSizing;
  #slot: HTMLElement;
  #observer: ResizeObserver | undefined;
  #cancelFrame: (() => void) | undefined;
  readonly #ids: ReturnType<typeof reserveLivePrefix>;
  readonly #motionStyle: HTMLStyleElement;
  #appearance: KeyboardScene['appearance'];
  #pressedMode: KeyboardScene['pressedMode'];
  #drawing: ReturnType<typeof buildSvg>;
  #intrinsicSize: Viewport;
  #viewport: Viewport | null = null;
  #animation: ResolvedAnimation;
  #frontMotion: FrontMotion | undefined;
  #ivoryMotion: IvoryMotion | undefined;
  #ivoryLayer: { host: HTMLDivElement; canvas: HTMLCanvasElement; display: ReturnType<typeof mountIvoryDisplay> } | undefined;
  #active = false;

  constructor(
    container: HTMLElement, scene: KeyboardScene, sizing: MountSizing, animation: ResolvedAnimation,
    private readonly onObservedResize: () => void,
  ) {
    if (Object.hasOwn(container, mountOwner)) {
      throw new Error('Keyboard container already has a mounted instance');
    }

    this.#container = container;
    this.#sizing = sizing;
    this.#intrinsicSize = { width: scene.width, height: scene.height };
    this.#appearance = scene.appearance;
    this.#pressedMode = scene.pressedMode;
    this.#animation = animation;
    this.#slot = this.#createSlot(sizing);
    this.#motionStyle = container.ownerDocument.createElement('style');
    this.#ids = reserveLivePrefix(container);
    try {
      this.#drawing = this.#buildDrawing(scene);
      this.#position(this.#drawing.root, sizing);
      this.setAnimation(animation);
      Object.defineProperty(container, mountOwner, { value: true, configurable: true });
    } catch (error) {
      this.#ids.release();
      throw error;
    }

    this.#active = true;
    try {
      this.#updateFrontMotion();
      this.#updateIvoryMotion();
      this.resize();
      if (this.#slot !== container) {
        container.insertBefore(this.#slot, container.firstChild);
        this.#observer = this.#observe();
      }
      container.appendChild(this.#motionStyle);
    } catch (error) {
      this.destroy();
      throw error;
    }
  }

  #updateFrontMotion(): void {
    const window = this.#container.ownerDocument.defaultView;
    if (this.#drawing.projection && window) {
      this.#frontMotion ??= new FrontMotion(window, this.#animation);
    } else {
      this.#frontMotion?.destroy();
      this.#frontMotion = undefined;
    }
  }

  #updateIvoryMotion(): void {
    this.#ivoryMotion?.destroy();
    this.#removeIvoryLayer();
    const document = this.ownerDocument;
    const window = document.defaultView;
    const ivory = this.#drawing.ivory;
    const live = ivory?.artwork.live;
    if (window && ivory && live) {
      const host = document.createElement('div');
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      canvas.setAttribute('aria-hidden', 'true');
      canvas.style.cssText = 'display:block;position:absolute;pointer-events:none';
      host.appendChild(canvas);
      const display = mountIvoryDisplay(canvas, live.composite, live.noteAtPixel, ivory.width);
      this.#ivoryLayer = { host, canvas, display };
    }
    this.#ivoryMotion = window && ivory ? new IvoryMotion(window, ivory, this.#ivoryLayer?.display.presentFrame) : undefined;
  }

  #removeIvoryLayer(): void {
    this.#ivoryLayer?.display.dispose();
    this.#ivoryLayer?.host.remove();
    this.#ivoryLayer = undefined;
  }

  #positionIvoryLayer(viewport: Viewport): HTMLElement {
    const { host, canvas, display } = this.#ivoryLayer!;
    const { width, height } = this.#intrinsicSize;
    const scale = Math.min(viewport.width / width, viewport.height / height);
    const position = this.#sizing.mode === 'fixed' ? 'relative' : 'absolute';
    host.style.cssText = `position:${position};top:0;left:0;display:block;width:${viewport.width}px;height:${viewport.height}px`;
    canvas.style.left = `${(viewport.width - width * scale) / 2}px`;
    canvas.style.top = `${(viewport.height - height * scale) / 2}px`;
    canvas.style.width = `${width * scale}px`;
    canvas.style.height = `${height * scale}px`;
    this.#drawing.root.style.cssText = 'position:absolute;top:0;left:0';
    if (host.parentNode !== this.#slot) this.#slot.appendChild(host);
    display.resize();
    return host;
  }

  #buildDrawing(scene: KeyboardScene): ReturnType<typeof buildSvg> {
    const drawing = buildSvg(this.#container.ownerDocument, scene, this.#ids.prefix);
    scopeMotion(drawing.root, this.#ids.prefix);
    return drawing;
  }

  #createSlot(sizing: MountSizing): HTMLElement {
    if (sizing.mode === 'fixed') return this.#container;

    // A zero-footprint slot prevents the drawing from contributing to host size.
    const slot = this.#container.ownerDocument.createElement('div');
    slot.style.cssText = 'position:relative;display:block;width:0;height:0';
    return slot;
  }

  #observe(): ResizeObserver | undefined {
    const Observer = this.#container.ownerDocument.defaultView?.ResizeObserver;
    if (typeof Observer !== 'function') return;
    const observer = new Observer(() => {
      if (this.#active && this.#observer === observer) this.#queueResize();
    });
    try {
      observer.observe(this.#container);
    } catch (error) {
      observer.disconnect();
      throw error;
    }
    return observer;
  }

  #queueResize(): void {
    if (this.#cancelFrame) return;
    const view = this.#container.ownerDocument.defaultView;
    if (typeof view?.requestAnimationFrame !== 'function' || typeof view.cancelAnimationFrame !== 'function') {
      this.onObservedResize();
      return;
    }
    const frame = view.requestAnimationFrame(() => {
      if (this.#cancelFrame !== cancel) return;
      this.#cancelFrame = undefined;
      this.onObservedResize();
    });
    const cancel = () => view.cancelAnimationFrame(frame);
    this.#cancelFrame = cancel;
  }

  #cancelResize(): void {
    const cancel = this.#cancelFrame;
    this.#cancelFrame = undefined;
    cancel?.();
  }

  #position(root: SVGSVGElement, sizing: MountSizing): void {
    if (sizing.mode === 'container') {
      root.style.cssText = 'position:absolute;top:0;left:0';
    } else {
      root.removeAttribute('style');
    }
  }

  #measure(intrinsicSize: Viewport, sizing: MountSizing): Viewport | null {
    if (sizing.mode === 'container') {
      return measureContainer(this.#container);
    }
    return fixedViewport(intrinsicSize, sizing);
  }

  updateSizing(sizing: MountSizing, scene?: KeyboardScene): void {
    const keys = this.#drawing.keys;
    const previousArtwork = this.#drawing.ivory?.artwork;
    // MIDI fixes each key's layer and order. The same note set can be repositioned in place.
    const replacesKeys = scene && (Boolean(scene.projection) !== Boolean(this.#drawing.projection)
      || scene.keys.length !== keys.size || scene.keys.some(key => !keys.has(key.note)));
    const drawing = replacesKeys ? this.#buildDrawing(scene) : this.#drawing;
    const intrinsicSize = scene ? { width: scene.width, height: scene.height } : this.#intrinsicSize;
    const previousRoot = this.#drawing.root;
    const changesMode = sizing.mode !== this.#sizing.mode;
    const slot = changesMode ? this.#createSlot(sizing) : this.#slot;
    const observer = changesMode && sizing.mode === 'container' ? this.#observe() : undefined;
    let viewport: Viewport | null;
    // Measure container mode without the old fixed SVG contributing to host size.
    const previousContent = this.#ivoryLayer?.host ?? previousRoot;
    const detaching = changesMode && sizing.mode === 'container' && previousContent.parentNode === this.#container;
    const next = previousContent.nextSibling;
    if (detaching) previousContent.remove();
    try {
      viewport = this.#measure(intrinsicSize, sizing);
    } catch (error) {
      if (detaching) this.#container.insertBefore(previousContent, next);
      observer?.disconnect();
      throw error;
    }

    this.#cancelResize();
    if (scene) this.#frontMotion?.finish();
    if (scene || changesMode) this.#position(drawing.root, sizing);
    if (replacesKeys) {
      if (viewport && previousRoot.parentNode === slot) slot.replaceChild(drawing.root, previousRoot);
      else previousRoot.remove();
    } else if (scene) {
      updateSvg(drawing, scene, this.#ids.prefix, true);
    }
    if (changesMode) {
      if (this.#slot !== this.#container) this.#slot.remove();
      if (slot !== this.#container) this.#container.insertBefore(slot, this.#container.firstChild);
      this.#observer?.disconnect();
      this.#observer = observer;
      this.#slot = slot;
    }

    this.#drawing = drawing;
    if (scene) {
      this.#updateFrontMotion();
      if (scene.ivory?.artwork !== previousArtwork) this.#updateIvoryMotion();
    }
    this.#sizing = sizing;
    this.#intrinsicSize = intrinsicSize;
    if (scene) {
      this.#appearance = scene.appearance;
      this.#pressedMode = scene.pressedMode;
    }
    this.#applyViewport(viewport, replacesKeys);
  }

  setAnimation(animation: ResolvedAnimation): void {
    this.#animation = animation;
    this.#frontMotion?.setAnimation(animation);
    this.#ivoryMotion?.finish();
    updateMotion(this.#motionStyle, this.#ids.prefix, animation);
  }

  restyle(scene: KeyboardScene): void {
    this.#frontMotion?.finish();
    const previousArtwork = this.#drawing.ivory?.artwork;
    updateSvg(this.#drawing, scene, this.#ids.prefix);
    if (scene.ivory?.artwork !== previousArtwork) this.#updateIvoryMotion();
    this.#appearance = scene.appearance;
    this.#pressedMode = scene.pressedMode;
  }

  setKeyPressed(note: number, pressed: boolean): void {
    const nodes = this.#drawing.keys.get(note);
    if (!nodes) return;
    const presentation = keyPresentation(nodes.kind, this.#appearance, pressed, this.#pressedMode);
    updateKeyPresentation(nodes, presentation, this.#ids.prefix);
    this.#ivoryMotion?.move(note, pressed, this.#animation.enabled && this.#animation.duration > 0);
    if (nodes.frontFace && nodes.projectFace) {
      if (this.#frontMotion) this.#frontMotion.move(nodes.frontFace, nodes.projectFace, pressed);
      else nodes.frontFace.setAttribute('points', nodes.projectFace(Number(pressed)));
    }
  }

  resize(): void {
    this.#cancelResize();
    this.#applyViewport(this.#measure(this.#intrinsicSize, this.#sizing));
  }

  get viewport(): Viewport | null {
    return this.#viewport;
  }

  get ivoryHitTest() {
    return this.#ivoryLayer ? this.#hitMountedIvory : this.#drawing.ivory?.artwork.hitTest;
  }

  #hitMountedIvory = (clientX: number, clientY: number): number | null => {
    const screen = this.#drawing.root.getScreenCTM?.();
    // Regular fitting uses the exact Canvas bounds, which can round differently from the SVG viewport.
    if (screen && screen.a > 0 && screen.a === screen.d && screen.b === 0 && screen.c === 0) {
      return this.#ivoryLayer?.display.hitTest(clientX, clientY) ?? null;
    }
    const point = this.toLayoutPoint(clientX, clientY);
    if (!point) return null;
    return this.#drawing.ivory?.artwork.live?.noteAtPixel(Math.floor(point.x), Math.floor(point.y)) ?? null;
  };

  get ownerDocument(): Document {
    return this.#container.ownerDocument;
  }

  toLayoutPoint(clientX: number, clientY: number): { x: number; y: number } | null {
    const { root } = this.#drawing;
    if (!this.#viewport || !root.isConnected || typeof root.getScreenCTM !== 'function'
        || root.getClientRects().length === 0) return null;
    const style = root.ownerDocument.defaultView?.getComputedStyle(root);
    if (style?.visibility === 'hidden' || style?.visibility === 'collapse') return null;
    try {
      const inverse = root.getScreenCTM()?.inverse();
      if (!inverse) return null;
      const x = inverse.a * clientX + inverse.c * clientY + inverse.e;
      const y = inverse.b * clientX + inverse.d * clientY + inverse.f;
      if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
      const projection = this.#drawing.projection;
      return projection ? projection.unproject(x, y) : { x, y };
    } catch {
      // Legacy implementations can throw when inverting a singular matrix.
      return null;
    }
  }

  #applyViewport(viewport: Viewport | null, replacesKeys = false): void {
    const { root } = this.#drawing;
    if (!viewport) {
      root.remove();
      this.#ivoryLayer?.host.remove();
      this.#viewport = null;
    } else {
      const previous = this.#viewport;
      if (previous && sameViewport(viewport, previous, this.#sizing.mode)) {
        if (replacesKeys) sizeSvg(root, previous);
      } else {
        sizeSvg(root, viewport);
        this.#viewport = Object.freeze(viewport);
      }
      const host = this.#ivoryLayer ? this.#positionIvoryLayer(viewport) : this.#slot;
      if (root.parentNode !== host) {
        host.appendChild(root);
      }
    }
  }

  stopObserving(): void {
    if (!this.#active) return;
    this.#active = false;
    try {
      this.#cancelResize();
    } finally {
      const observer = this.#observer;
      this.#observer = undefined;
      observer?.disconnect();
    }
  }

  destroy(): void {
    try {
      this.stopObserving();
    } finally {
      this.#frontMotion?.destroy();
      this.#ivoryMotion?.destroy();
      this.#removeIvoryLayer();
      this.#ids.release();
      this.#drawing.root.remove();
      this.#motionStyle.remove();
      this.#drawing.keys.clear();
      if (this.#slot !== this.#container) this.#slot.remove();
      Reflect.deleteProperty(this.#container, mountOwner);
    }
  }
}
