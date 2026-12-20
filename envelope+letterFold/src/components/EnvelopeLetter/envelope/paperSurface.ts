import { ASSETS } from "../assets";

const PAPER_SVG_TEMPLATE = "<svg xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" width=\"2048\" height=\"1201\" viewBox=\"0 0 2048 1201\"><defs><filter id=\"grain\" color-interpolation-filters=\"sRGB\"><feComponentTransfer><feFuncR type=\"linear\" slope=\"2.4\" intercept=\"-1.37\"/><feFuncG type=\"linear\" slope=\"2.4\" intercept=\"-1.37\"/><feFuncB type=\"linear\" slope=\"2.4\" intercept=\"-1.37\"/></feComponentTransfer></filter></defs><image width=\"2048\" height=\"1201\" filter=\"url(#grain)\" xlink:href=\"__PAPER_JPEG__\"/></svg>";

// Cache one decoded paper surface across theme changes and StrictMode remounts.
// The original JPEG is embedded inside the same SVG transfer filter at runtime.
let paperSurfaceReady: Promise<string> | undefined;
export function preparePaperSurface(): Promise<string> {
  if (!paperSurfaceReady) {
    paperSurfaceReady = (async () => {
      const response = await fetch(ASSETS.paperColor, { mode: "cors" });
      if (!response.ok) throw new Error(`Paper texture failed to load (${response.status}).`);
      const bytes = await response.arrayBuffer();
      const dataUri = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error || new Error("Paper texture could not be read."));
        reader.readAsDataURL(new Blob([bytes], { type: "image/jpeg" }));
      });
      const svg = PAPER_SVG_TEMPLATE.replace("__PAPER_JPEG__", dataUri);
      const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
      try {
        const image = new Image(); image.src = url;
        await image.decode();
        return url;
      } catch (error) { URL.revokeObjectURL(url); throw error; }
    })().catch((error) => { paperSurfaceReady = undefined; throw error; });
  }
  return paperSurfaceReady;
}
