import { memo } from "react";

import type { InkLine } from "#protocol/ink.ts";
import { pathOf, PENS, WIDTHS } from "#web/stage/sketch/ink-paths.ts";

// why: a drawing has hundreds of lines and only the last one changes while it grows.
export const InkStroke = memo(({ line }: { line: InkLine }) => (
  <path d={pathOf(line)} stroke={PENS[line.color]?.color} strokeWidth={WIDTHS[line.size]} />
));
