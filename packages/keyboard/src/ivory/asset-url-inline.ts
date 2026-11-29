// Vite selects this module for the single-file classic scripts.
declare const __PIANOREALM_IVORY_PNGS__: Readonly<Record<string, string | undefined>>;

export function bundledIvoryUrl(name: string): string | undefined {
  return __PIANOREALM_IVORY_PNGS__[name];
}
