import { ivoryHeight } from '../src/scene/ivory-study.js';

export function mountIvoryDisplay(
  canvas: HTMLCanvasElement, composite: (frames: readonly number[]) => HTMLCanvasElement,
  noteAtPixel: (x: number, y: number) => number | null,
  nativeWidth: number,
) {
  const view = canvas.ownerDocument.defaultView!;
  const screen = canvas.getContext('2d');
  if (!screen) throw new Error('Canvas is unavailable.');
  canvas.style.aspectRatio = `${nativeWidth} / ${ivoryHeight}`;
  let frames: readonly number[] = [];
  let resolution: MediaQueryList | undefined;

  const draw = () => {
    screen.imageSmoothingEnabled = true;
    screen.drawImage(composite(frames), 0, 0, canvas.width, canvas.height);
  };
  const resize = () => {
    const cssWidth = canvas.getBoundingClientRect().width;
    if (!cssWidth) return;
    // Match Ivory's fit → key width → native scale arithmetic at half-pixel rounding boundaries.
    const keyWidth = cssWidth * 209 / nativeWidth;
    const scale = keyWidth / 209;
    const fittedWidth = Math.min(cssWidth, nativeWidth * scale);
    const cssHeight = ivoryHeight * scale;
    // Use Ivory's backing-store rounding and let Firefox paint a regular HTML canvas.
    const dpr = Math.min(view.devicePixelRatio || 1, 2, 4096 / Math.max(fittedWidth, cssHeight));
    const width = Math.max(1, Math.round(fittedWidth * dpr));
    const height = Math.max(1, Math.round(cssHeight * dpr));
    if (width === canvas.width && height === canvas.height) return;
    canvas.width = width;
    canvas.height = height;
    draw();
  };
  const watchResolution = () => {
    resolution?.removeEventListener?.('change', watchResolution);
    resolution = view.matchMedia?.(`(resolution: ${view.devicePixelRatio}dppx)`);
    resolution?.addEventListener?.('change', watchResolution, { once: true });
    resize();
  };
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : undefined;
  observer?.observe(canvas);
  view.addEventListener('resize', resize);
  watchResolution();
  return {
    resize,
    hitTest(clientX: number, clientY: number): number | null {
      if (!canvas.isConnected || view.getComputedStyle(canvas).visibility !== 'visible') return null;
      const bounds = canvas.getBoundingClientRect();
      const scale = bounds.width / nativeWidth;
      const x = clientX - bounds.left;
      const y = clientY - bounds.top;
      const cssHeight = ivoryHeight * scale;
      if (x < 0 || x >= bounds.width || y < 0 || y >= cssHeight) return null;
      return noteAtPixel(Math.floor(x / scale), Math.floor(y / cssHeight * ivoryHeight));
    },
    presentFrame(nextFrames: readonly number[]) {
      frames = nextFrames;
      draw();
    },
    dispose() {
      observer?.disconnect();
      view.removeEventListener('resize', resize);
      resolution?.removeEventListener?.('change', watchResolution);
    },
  };
}
