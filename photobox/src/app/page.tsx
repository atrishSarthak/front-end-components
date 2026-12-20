import { PhotoBox } from "@/components/photo-box";
import { present } from "@/data/christmas";

export default function Home() {
  return (
    <main className="h-dvh">
      <PhotoBox {...present} />
    </main>
  );
}
