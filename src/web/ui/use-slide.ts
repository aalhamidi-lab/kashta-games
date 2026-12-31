import { useLayoutEffect, useRef } from "react";

import { wantsCalm } from "#web/ui/calm.ts";

const SLIDE: KeyframeAnimationOptions = { duration: 650, easing: "cubic-bezier(0.22, 1, 0.36, 1)" };

// what: a list whose rows slide to their new places when the order changes. Each row carries its name in `data-row`.
export const useSlide = () => {
  const list = useRef<HTMLOListElement>(null);
  const places = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const before = places.current;
    places.current = new Map();
    for (const row of list.current?.querySelectorAll<HTMLElement>("[data-row]") ?? []) {
      const { offsetTop, dataset } = row;
      const name = dataset.row ?? "";
      const from = before.get(name) ?? offsetTop;
      places.current.set(name, offsetTop);
      if (from !== offsetTop && !wantsCalm()) {
        row.animate([{ transform: `translateY(${from - offsetTop}px)` }, { transform: "none" }], SLIDE);
      }
    }
  });
  return list;
};
