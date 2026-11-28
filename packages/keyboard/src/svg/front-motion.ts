import type { AnimationEasing, ResolvedAnimation } from '../config/animation.js';

const curves = {
  ease: [0.25, 0.1, 0.25, 1],
  'ease-in': [0.42, 0, 1, 1],
  'ease-out': [0, 0, 0.58, 1],
  'ease-in-out': [0.42, 0, 0.58, 1],
} as const;

function cubic(t: number, a: number, b: number): number {
  const u = 1 - t;
  return 3 * u * u * t * a + 3 * u * t * t * b + t ** 3;
}

function ease(progress: number, easing: AnimationEasing): number {
  if (progress <= 0 || progress >= 1 || easing === 'linear') return progress;
  const [x1, y1, x2, y2] = curves[easing];
  let low = 0;
  let high = 1;
  // CSS timing keywords describe y as a function of the curve's x coordinate.
  for (let index = 0; index < 16; index++) {
    const middle = (low + high) / 2;
    if (cubic(middle, x1, x2) < progress) low = middle;
    else high = middle;
  }
  return cubic((low + high) / 2, y1, y2);
}

interface Travel {
  readonly points: (depth: number) => string;
  readonly start: number;
  readonly from: number;
  readonly to: number;
  depth: number;
}

/** Animate only the projected face points, with one frame callback per mount. */
export class FrontMotion {
  readonly #moves = new Map<SVGElement, Travel>();
  readonly #preference: MediaQueryList | undefined;
  #frame: number | undefined;

  constructor(private readonly window: Window, private animation: ResolvedAnimation) {
    this.#preference = window.matchMedia?.('(prefers-reduced-motion: no-preference)');
    this.#preference?.addEventListener?.('change', this.finish);
  }

  setAnimation(animation: ResolvedAnimation): void {
    this.finish();
    this.animation = animation;
  }

  move(element: SVGElement, points: Travel['points'], pressed: boolean): void {
    const to = Number(pressed);
    if (!this.animation.enabled || !this.animation.duration || !this.#preference?.matches
        || typeof this.window.requestAnimationFrame !== 'function' || typeof this.window.cancelAnimationFrame !== 'function') {
      this.#moves.delete(element);
      element.setAttribute('points', points(to));
      return;
    }
    const from = this.#moves.get(element)?.depth ?? 1 - to;
    this.#moves.set(element, { points, from, to, depth: from, start: this.window.performance.now() });
    if (this.#frame === undefined) this.#frame = this.window.requestAnimationFrame(this.#tick);
  }

  #tick = (now: number): void => {
    this.#frame = undefined;
    for (const [element, move] of this.#moves) {
      const progress = Math.max(0, Math.min(1, (now - move.start) / this.animation.duration));
      move.depth = progress === 1 ? move.to : move.from + (move.to - move.from) * ease(progress, this.animation.easing);
      element.setAttribute('points', move.points(move.depth));
      if (progress === 1) this.#moves.delete(element);
    }
    if (this.#moves.size) this.#frame = this.window.requestAnimationFrame(this.#tick);
  };

  finish = (): void => {
    if (this.#frame !== undefined) this.window.cancelAnimationFrame(this.#frame);
    this.#frame = undefined;
    for (const [element, move] of this.#moves) element.setAttribute('points', move.points(move.to));
    this.#moves.clear();
  };

  destroy(): void {
    this.finish();
    this.#preference?.removeEventListener?.('change', this.finish);
  }
}
