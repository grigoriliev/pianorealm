export function bundledIvoryUrl(name: string): string {
  return new URL(`./ivory-assets/${name}?no-inline`, import.meta.url).href;
}
