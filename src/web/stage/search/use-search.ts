import { useRef, useState, type MouseEvent, type PointerEvent } from "react";

import { lineBetween, wordBetween, type SearchView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { snapped } from "#web/stage/search/snapped.ts";
import { useAct, useTable } from "#web/table/use-table.ts";

interface Line {
  from: number;
  to: number;
}

const cellUnder = ({ clientX, clientY, currentTarget }: PointerEvent, size: number) => {
  const { top, right, width, height } = currentTarget.getBoundingClientRect();
  const within = (part: number) => Math.min(size - 1, Math.max(0, Math.floor(part * size)));
  // why: the first column is on the right, as people read.
  return within((clientY - top) / height) * size + within((right - clientX) / width);
};

// why: a browser hands a wide touch to the nearest thing that can be clicked, and that was a button over the first row.
const keepTap = (event: MouseEvent) => event.preventDefault();

// what: a finger drawn along a word finds it, and so do two taps, one at each end.
export const useSearch = (ask: SearchView) => {
  const { now } = useTable();
  const act = useAct();
  const { id, size, letters, words, mine } = ask;
  const [line, setLine] = useState<Line | null>(null);
  // why: a word lights up under the finger at once, before the game has answered.
  const [kept, setKept] = useState<ReadonlyMap<number, number[]>>(new Map());
  const [miss, setMiss] = useState<{ no: number; cells: number[] } | null>(null);
  const held = useRef<number | null>(null);
  const tapped = useRef<number | null>(null);

  const send = async (word: number, ends: Line) => {
    const refusal = await act({ type: "trace", ask: id, ...ends, at: now() });
    // why: a word that the game did not take must not stay marked, or somebody would count on its points.
    if (refusal !== null && refusal !== "movedOn")
      setKept(all => new Map([...all].filter(([place]) => place !== word)));
  };
  const find = ({ from, to }: Line) => {
    const cells = lineBetween(from, to, size);
    const word = wordBetween(letters, words, cells);
    if (word === -1) return false;
    if (kept.has(word) || mine.includes(word)) return true;
    setKept(all => new Map(all).set(word, cells));
    playCue("pop");
    void send(word, { from, to });
    return true;
  };
  const findOrMiss = (drawn: Line) => {
    if (!find(drawn)) setMiss({ no: (miss?.no ?? 0) + 1, cells: lineBetween(drawn.from, drawn.to, size) });
  };

  const press = (event: PointerEvent) => {
    const cell = cellUnder(event, size);
    // why: a finger may leave the letters on its way and still draws its line.
    event.currentTarget.setPointerCapture(event.pointerId);
    held.current = cell;
    setLine({ from: tapped.current ?? cell, to: cell });
  };
  const drag = (event: PointerEvent) => {
    if (held.current === null) return;
    const to = snapped(held.current, cellUnder(event, size), size);
    if (to !== held.current) setLine({ from: held.current, to });
  };
  const lift = (event: PointerEvent) => {
    const from = held.current;
    if (from === null) return;
    held.current = null;
    const to = snapped(from, cellUnder(event, size), size);
    const before = tapped.current;
    tapped.current = null;
    setLine(null);
    if (to !== from) findOrMiss({ from, to });
    else if (before === null || !find({ from: before, to })) {
      tapped.current = from;
      setLine({ from, to });
    }
  };
  const letGo = () => {
    held.current = null;
    setLine(null);
  };
  return {
    kept,
    miss,
    line: line === null ? [] : lineBetween(line.from, line.to, size),
    hands: { onPointerDown: press, onPointerMove: drag, onPointerUp: lift, onPointerCancel: letGo, onClick: keepTap },
  };
};
