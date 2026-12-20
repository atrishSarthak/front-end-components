import { useEffect, useState, type RefObject } from "react";

export type Theme = "auto" | "light" | "dark";

export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const media = matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);
  return matches;
}

/** "auto" follows the nearest themed ancestor, then the OS preference. */
export function useResolvedTheme(theme: Theme, ref: RefObject<HTMLElement | null>) {
  const osDark = useMediaQuery("(prefers-color-scheme: dark)");
  const [hostTheme, setHostTheme] = useState<"light" | "dark" | null>(null);
  useEffect(() => {
    if (theme !== "auto") return;
    const read = () => {
      const host = ref.current?.parentElement?.closest('.dark, .light, [data-theme="dark"], [data-theme="light"]');
      if (!host) return setHostTheme(null);
      setHostTheme(host.classList.contains("dark") || host.getAttribute("data-theme") === "dark" ? "dark" : "light");
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ["class", "data-theme"] });
    return () => observer.disconnect();
  }, [theme, ref]);
  if (theme !== "auto") return theme;
  return hostTheme ?? (osDark ? "dark" : "light");
}
