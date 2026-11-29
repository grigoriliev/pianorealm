import { ivoryAnimatedNotes, ivoryLastFrame } from '../scene/ivory-study.js';
import type { IvoryScene } from '../scene/ivory-study.js';

interface KeyTravel {
  depth: number;
  from: number;
  target: number;
  started: number;
  duration: number;
}

/** The local Ivory fixture uses the reference curves at its default velocity of 80. */
export class IvoryMotion {
  readonly #keys = new Map<number, KeyTravel>();
  readonly #preference: MediaQueryList | undefined;
  #request: number | undefined;
  #frames: number[];

  constructor(private readonly window: Window, private readonly scene: IvoryScene) {
    this.#preference = window.matchMedia?.('(prefers-reduced-motion: no-preference)');
    this.#preference?.addEventListener?.('change', this.finish);
    ivoryAnimatedNotes(scene.artwork.range).forEach((note, index) => {
      const depth = Number(scene.pressed[index]);
      this.#keys.set(note, { depth, from: depth, target: depth, started: 0, duration: 0 });
    });
    this.#frames = scene.pressed.map(held => Number(held) * ivoryLastFrame);
    scene.artwork.presentFrame?.(this.#frames);
  }

  move(note: number, pressed: boolean, animate: boolean): void {
    const key = this.#keys.get(note);
    if (!key) return;
    key.target = Number(pressed);
    if (!animate || !this.scene.artwork.presentFrame || !this.#preference?.matches
        || typeof this.window.requestAnimationFrame !== 'function'
        || typeof this.window.cancelAnimationFrame !== 'function') {
      this.#settle(key);
      this.#paint();
      return;
    }
    key.from = key.depth;
    key.started = this.window.performance.now();
    key.duration = pressed ? 150 - 115 * 80 / 127 : 110;
    if (this.#request === undefined) this.#request = this.window.requestAnimationFrame(this.#tick);
  }

  #paint(): void {
    const frames = Array.from(this.#keys.values(), key => Math.round(key.depth * ivoryLastFrame));
    if (frames.every((frame, index) => frame === this.#frames[index])) return;
    const { artwork } = this.scene;
    artwork.presentFrame?.(frames);
    this.#frames = frames;
  }

  #settle(key: KeyTravel): void {
    key.depth = key.target;
    key.duration = 0;
  }

  #tick = (now: number): void => {
    this.#request = undefined;
    let active = false;
    for (const key of this.#keys.values()) {
      if (!key.duration) continue;
      const t = Math.min(1, Math.max(0, (now - key.started) / key.duration));
      if (t === 1) {
        this.#settle(key);
      } else {
        const progress = key.target ? t * t * (3 - 2 * t) : 1 - (1 - t) ** 2;
        key.depth = key.from + (key.target - key.from) * progress;
        active = true;
      }
    }
    this.#paint();
    if (active) this.#request = this.window.requestAnimationFrame(this.#tick);
  };

  finish = (): void => {
    if (this.#request !== undefined) this.window.cancelAnimationFrame(this.#request);
    this.#request = undefined;
    for (const key of this.#keys.values()) this.#settle(key);
    this.#paint();
  };

  destroy(): void {
    this.finish();
    this.#preference?.removeEventListener?.('change', this.finish);
  }
}
