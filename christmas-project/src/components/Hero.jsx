import { HEADING, DESCRIPTION, COLORS, WORDMARK, TARTAN } from "@/config/site";

// The page the preloader reveals. Background sits at z-0, text at z-[2],
// so the snow canvases can slide in between them for real depth.
export default function Hero() {
  return (
    <section
      className="relative w-full h-screen overflow-hidden"
      style={{ backgroundColor: COLORS.heroBg }}
    >
      <div className="absolute inset-0 z-[2]">
        <div className="absolute left-0 top-0 w-full px-6 pt-[2vh]">
          {/* Letters are cut out of the tartan fabric */}
          <h1
            className={`${WORDMARK} bg-clip-text text-transparent`}
            style={{
              backgroundColor: COLORS.heroText,
              backgroundImage: `url(${TARTAN})`,
              backgroundSize: "50vw auto",
              backgroundPosition: "center",
            }}
          >
            {HEADING}
          </h1>
        </div>

        <div
          className="absolute left-0 top-1/2 w-full h-0.5"
          style={{ backgroundColor: COLORS.heroText }}
        />

        <div className="absolute left-0 top-1/2 w-full flex justify-center px-6 pt-10">
          <p className="max-w-162.5 text-center text-lg md:text-xl leading-relaxed font-medium"
            style={{ color: COLORS.heroBody }}
          >
            {DESCRIPTION}
          </p>
        </div>
      </div>
    </section>
  );
}
