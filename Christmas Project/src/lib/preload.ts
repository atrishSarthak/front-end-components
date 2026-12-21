/** Resolves once an image is downloaded and decoded (never rejects: a missing image must not block the experience). */
export function preloadImage(src: string): Promise<void> {
  return new Promise((resolve) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => image.decode().catch(() => undefined).then(() => resolve());
    image.onerror = () => resolve();
    image.src = src;
  });
}

export function preloadImages(sources: readonly string[]) {
  return Promise.all(sources.map(preloadImage)).then(() => undefined);
}

/** Fonts listed by family/weight are fetched only when used; ask for them up front. */
export function preloadFonts(fonts: readonly string[]) {
  if (!('fonts' in document)) return Promise.resolve();
  return Promise.all(fonts.map((font) => document.fonts.load(font).catch(() => undefined))).then(() => undefined);
}
