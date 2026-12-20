import type { Strip } from "@/components/photo-box";

/**
 * What goes in the present. Replace the names, the message and the strips. The frames are
 * placeholders: put your own pictures in `public/booth` and list four per strip.
 */
const frame = (id: number, x = 0.5, y = 0.5, zoom = 1) => ({ src: `/booth/placeholder-${id}.jpg`, x, y, zoom });

const strips: Strip[] = [
  {
    id: "first",
    note: "the one where you laughed first",
    alt: "Four black and white frames: a hug on a cobbled street, then a mother and daughter crouched on a pavement",
    frames: [frame(838, 0.78, 0.55, 1.5), frame(838, 0.76, 0.47, 2.2), frame(822, 0.33, 0.52, 1.7), frame(822, 0.31, 0.45, 2.4)],
  },
  {
    id: "bench",
    note: "trying to look serious",
    alt: "Four black and white frames: two people on a bench by the sea, then a man and his dog in long grass",
    frames: [frame(129, 0.55, 0.45, 1.5), frame(129, 0.57, 0.38, 2.2), frame(129), frame(1012, 0.66, 0.55, 1.6)],
  },
  {
    id: "faces",
    note: "Christmas jumpers, obviously",
    alt: "Four black and white portraits: a woman in sunglasses holding flowers, then a woman with curly hair",
    frames: [frame(64, 0.5, 0.45, 1.4), frame(64, 0.47, 0.36, 2), frame(1027, 0.55, 0.5, 1.2), frame(1027, 0.6, 0.52, 1.7)],
  },
  {
    id: "guitar",
    note: "we never could do the last pose",
    alt: "Four black and white frames: a woman laughing with a guitar, then a bride by a car window",
    frames: [frame(836, 0.45, 0.35, 1.5), frame(836, 0.42, 0.28, 2.1), frame(1013, 0.4, 0.4, 1.5), frame(1013, 0.35, 0.35, 2)],
  },
  {
    id: "spare",
    note: "for your fridge",
    alt: "Four black and white frames: a man in a scarf, a man with his dog, friends on a beach and a hug",
    frames: [frame(1005, 0.5, 0.4, 1.5), frame(1012, 0.62, 0.5, 2.2), frame(449, 0.4, 0.6, 1.3), frame(822, 0.3, 0.5, 1.3)],
  },
];

export const present = {
  to: "Alex",
  from: "Sam",
  message:
    "It's been far too long since we were in the same room. I couldn't be there this year, so I dragged us into a photo booth anyway. Keep these until we take real ones.",
  stamp: "Christmas 2026",
  strips,
};
