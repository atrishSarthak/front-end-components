import html2canvas from "html2canvas";

/** Draws the letter's real DOM text to a canvas, for use as the paper's texture. */
export async function captureLetter(element: HTMLElement) {
  const family = getComputedStyle(element).fontFamily;
  await document.fonts.load(`400 24px ${family}`);
  await document.fonts.ready;
  return html2canvas(element, {
    scale: 2,
    logging: false,
    backgroundColor: getComputedStyle(element).backgroundColor,
    // On the page the source is transparent; only the copy being drawn is shown.
    onclone: (_document, clone) => {
      clone.style.opacity = "1";
      clone.style.visibility = "visible";
    },
  });
}
