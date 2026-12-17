"use client";

import { useEffect } from "react";
import { SnowFall as SnowEngine } from "@/lib/snowfall";
import { SNOW } from "@/config/site";

// Mount it to start snowing, unmount it to stop. Renders nothing itself:
// the engine owns two fixed canvases (behind and in front of the page content).
export default function SnowFall(props) {
  useEffect(() => {
    const snow = new SnowEngine({ ...SNOW, ...props });
    return () => snow.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
