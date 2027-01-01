import { useRef, useState, type PointerEvent } from "react";

import { MOST_LINES, MOST_NUMBERS, PAPER, type InkLine } from "#protocol/ink.ts";
import { playCue } from "#web/sound/cues.ts";
import { useInk } from "#web/stage/sketch/use-ink.ts";
import { useTable } from "#web/table/use-table.ts";

const LEAST_STEP = 7;

const within = (value: number, most: number) => Math.round(Math.min(most, Math.max(0, value)));

const placeOn = ({ currentTarget, clientX, clientY }: PointerEvent<SVGSVGElement>) => {
  const { left, top, width, height } = currentTarget.getBoundingClientRect();
  return {
    x: within(((clientX - left) / width) * PAPER.width, PAPER.width),
    y: within(((clientY - top) / height) * PAPER.height, PAPER.height),
  };
};

interface Drawn {
  no: number;
  line: InkLine;
  pointer: number;
}

export const usePen = (paper: string, onStart: () => void) => {
  const { ink } = useTable();
  const lines = useInk(paper);
  const [color, setColor] = useState(0);
  const [size, setSize] = useState(0);
  const drawn = useRef<Drawn | null>(null);
  // why: the whole drawing goes with one tap, and a tap that was not meant has to be taken back.
  const [wiped, setWiped] = useState<readonly InkLine[]>([]);

  const put = (next: Drawn) => {
    drawn.current = next;
    ink.draw(paper, next.no, [next.line]);
  };
  const start = (event: PointerEvent<SVGSVGElement>) => {
    // why: a second finger or the side of a hand would draw a line across the paper.
    if (drawn.current !== null || lines.length >= MOST_LINES) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setWiped([]);
    onStart();
    const { x, y } = placeOn(event);
    put({ no: lines.length, pointer: event.pointerId, line: { color, size, points: [x, y] } });
  };
  const move = (event: PointerEvent<SVGSVGElement>) => {
    const now = drawn.current;
    if (now?.pointer !== event.pointerId) return;
    const { x, y } = placeOn(event);
    const { points } = now.line;
    const [lastX = 0, lastY = 0] = points.slice(-2);
    if (Math.hypot(x - lastX, y - lastY) < LEAST_STEP) return;
    if (points.length < MOST_NUMBERS) put({ ...now, line: { ...now.line, points: [...points, x, y] } });
    else if (now.no + 1 < MOST_LINES)
      put({ ...now, no: now.no + 1, line: { ...now.line, points: [lastX, lastY, x, y] } });
  };
  const end = ({ pointerId }: PointerEvent<SVGSVGElement>) => {
    if (drawn.current?.pointer === pointerId) drawn.current = null;
  };
  const wipeFrom = (no: number) => {
    playCue("tap");
    drawn.current = null;
    ink.draw(paper, no, []);
  };
  const undo = () => {
    if (lines.length > 0) {
      wipeFrom(lines.length - 1);
      return;
    }
    playCue("tap");
    ink.draw(paper, 0, [...wiped]);
    setWiped([]);
  };
  const clear = () => {
    setWiped(lines);
    wipeFrom(0);
  };
  return {
    pen: { onPointerDown: start, onPointerMove: move, onPointerUp: end, onPointerCancel: end },
    color,
    setColor,
    size,
    setSize,
    isEmpty: lines.length === 0,
    mayUndo: lines.length > 0 || wiped.length > 0,
    undo,
    clear,
  };
};
