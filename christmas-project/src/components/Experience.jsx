"use client";

import { useState } from "react";
import Hero from "./Hero";
import Preloader from "./Preloader";
import SnowFall from "./SnowFall";

// Orchestrates the page: the preloader plays first; the instant its panels
// start splitting open, the snow begins fading in over the hero.
// Future sections go below <Hero /> and are rendered the same way.
export default function Experience() {
  const [snowing, setSnowing] = useState(false);

  return (
    <>
      <Hero />
      <Preloader onSplit={() => setSnowing(true)} />
      {snowing && <SnowFall />}
    </>
  );
}
