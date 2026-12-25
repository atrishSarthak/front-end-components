import { LETTER } from "../dimensions";

/**
 * Draws the letter's text onto a canvas, for use as the paper's texture: each paragraph
 * of the source element, wrapped and set as the source is styled (letter.css: its font,
 * line height, padding, paragraph gap, vertical centring and paper colour).
 *
 * Drawn directly rather than with html2canvas, which clones the whole page to draw one
 * element: on this site (a long page) that took over a second, a visible freeze.
 */
export async function captureLetter(element: HTMLElement) {
  const style = getComputedStyle(element);
  const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  await document.fonts.load(font);
  await document.fonts.ready;

  const scale = 2;
  const width = LETTER.width;
  const height = LETTER.height;
  const fontSize = parseFloat(style.fontSize);
  const lineHeight = parseFloat(style.lineHeight) || fontSize * 1.2;
  const gap = parseFloat(style.rowGap) || 0;
  const padLeft = parseFloat(style.paddingLeft);
  const padRight = parseFloat(style.paddingRight);
  const measureWidth = width - padLeft - padRight;

  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const context = canvas.getContext("2d")!;
  context.scale(scale, scale);
  context.fillStyle = style.backgroundColor;
  context.fillRect(0, 0, width, height);
  context.font = font;
  context.fillStyle = style.color;
  context.textBaseline = "alphabetic";

  // Wrap each paragraph to the text width.
  const paragraphs = [...element.querySelectorAll("p")].map((p) => (p.textContent ?? "").replace(/\s+/g, " ").trim());
  const blocks = paragraphs.map((text) => {
    const lines: string[] = [];
    let line = "";
    for (const word of text.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (line && context.measureText(next).width > measureWidth) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line) lines.push(line);
    return lines;
  });

  // Centred down the sheet, as the source's flex column is.
  const total = blocks.reduce((sum, lines) => sum + lines.length * lineHeight, 0) + gap * Math.max(0, blocks.length - 1);
  let y = (height - total) / 2;
  // Where a line's baseline sits in its line box (half-leading above the ascent).
  const metrics = context.measureText("Hg");
  const ascent = metrics.fontBoundingBoxAscent ?? fontSize * 0.8;
  const descent = metrics.fontBoundingBoxDescent ?? fontSize * 0.2;
  const baseline = (lineHeight - (ascent + descent)) / 2 + ascent;
  for (const lines of blocks) {
    for (const line of lines) {
      context.fillText(line, padLeft, y + baseline);
      y += lineHeight;
    }
    y += gap;
  }
  return canvas;
}
