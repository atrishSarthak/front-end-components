import { ClothesRack } from "@/components/dimaac/clothes-rack";

// Knobs for the rack live here so they're easy to tweak. All of these are the component's
// defaults for now; see the prop docs at the top of src/components/dimaac/clothes-rack.tsx.
const RACK = {
  restAngle: 80, // how far garments are turned away at rest (degrees, 90 = edge-on)
  gap: 7, // space between garments, % of a garment's width
  activeScale: 1, // how much the facing garment grows (1 to 1.2)
  swing: 0, // how far a pushed hanger tilts (degrees)
  duration: 0.25, // seconds to turn and face you
  flow: 1, // how loose the fabric is (0 stiff, 2 very loose)
  breeze: 0, // idle draught along the rail (0 off, 1 gentle)
  rail: "chrome" as const,
  hanger: "wood" as const,
  size: 0.4, // share of the box height a garment takes
  showCaption: true,
  detail: true,
  showAction: true,
  actionLabel: "See availability",
};

export default function Home() {
  return (
    <main className="flex h-dvh flex-col bg-neutral-100 dark:bg-neutral-950">
      <header className="px-6 pt-6 text-sm font-medium tracking-wide text-neutral-500">
        Clothes Rack
      </header>
      {/* The rack fills its parent, so the parent needs a real size */}
      <div className="min-h-0 flex-1">
        <ClothesRack {...RACK} className="h-full w-full" />
      </div>
    </main>
  );
}
