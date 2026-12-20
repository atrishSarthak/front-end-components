import { PhotoBox } from "@/components/ui/photo-box";

export default function Home() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-linear-to-b from-[#f1f1f1] via-[#ececec] to-[#d9d9d9] p-4 sm:p-8">
      <PhotoBox />
    </main>
  );
}
