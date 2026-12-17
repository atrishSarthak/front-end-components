// Shared copy + design tokens. Hero and Preloader both read from here so the
// preloader's wordmark always lines up exactly with the hero underneath it.

export const HEADING = "Merry Christmas";

export const DESCRIPTION =
  "A quiet night, a little snow, and everything slowing down for a moment.";

// Two colours, swapped between preloader and hero (like the original scissors loader):
//   preloader: RED panels, BLUE text   ->   hero: BLUE background, RED text
const RED = "#E0182D";
const BLUE = "#0B2A6B";

// Tartan fabric used for the preloader panels and the hero wordmark.
// (Compressed copy of "Smooth cranberry tartan background.png".)
export const TARTAN = "/tartan.jpg";

export const COLORS = {
  panel: RED, // fallback while the tartan loads
  loaderText: BLUE, // preloader wordmark
  heroBg: BLUE, // hero background (flat)
  heroText: RED, // centre line (wordmark itself is filled with tartan)
  heroBody: "#F3F5FA", // hero description
};

export const WORDMARK =
  "w-full text-center whitespace-nowrap select-none font-black uppercase tracking-[-0.055em] leading-[0.85] text-[8vw]";

// Snow tuning. Z-indexes must sit between the hero background (0) / hero text (2)
// and anything that should cover the snow.
export const SNOW = {
  density: 0.2,
  speed: 0.6,
  wind: 0.3,
  size: 1.2,
  pointerStrength: 0.3,
  backZ: 1, // far flakes: above hero background, below hero text
  frontZ: 3, // near flakes: above hero text
};
