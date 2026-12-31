import { useState } from "react";

import type { Segment } from "#game/index.ts";

// what: which curtain to draw. There is none over the first page, nor over the closing, which has a ceremony of its own.
export const useCurtain = (segment: Segment) => {
  const [drawn, setDrawn] = useState({ segment, no: 0 });
  if (segment !== drawn.segment) setDrawn({ segment, no: drawn.no + 1 });
  return { no: drawn.no, isDrawn: drawn.no > 0 && segment !== "closing" };
};
