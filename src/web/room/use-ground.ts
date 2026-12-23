import { useEffect } from "react";

import type { Segment } from "#game/index.ts";

// why: the colour belongs to the whole page, or the edges show another one when a phone scrolls past the end.
export const useGround = (segment: Segment) => {
  useEffect(() => {
    const { documentElement } = document;
    documentElement.dataset.segment = segment;
    const ground = getComputedStyle(documentElement).getPropertyValue("--ground").trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", ground);
    return () => {
      delete documentElement.dataset.segment;
    };
  }, [segment]);
};
