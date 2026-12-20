import { PhotoBox } from "@/components/photo-box";
import { iceland } from "@/data/iceland";

export default function Home() {
  return (
    <main className="h-dvh">
      <PhotoBox photos={iceland} title="Iceland" subtitle="Summer, eight prints" />
    </main>
  );
}
