import { describe, expect, it } from "vitest";

import { inkMessages, NO_DRAWING, withInk, type Drawing } from "#protocol/ink.ts";
import { MAX_MESSAGE } from "#protocol/messages.ts";

const line = (x: number, numbers = 4) => ({ color: 0, size: 0, points: Array.from({ length: numbers }, () => x) });
const linesTo = (count: number, numbers?: number) => Array.from({ length: count }, (_, at) => line(at, numbers));
const sentOf = (drawing: Drawing, from = 0) =>
  inkMessages(drawing, from).reduce(withInk, { ...drawing, lines: drawing.lines.slice(0, from) });

describe("a drawing in messages", () => {
  it("arrives whole, however long it is, in messages that are each short", () => {
    for (const lines of [linesTo(1), linesTo(61), linesTo(150, 240), linesTo(400)]) {
      const drawing = { paper: "p", lines };
      expect(sentOf(drawing)).toEqual(drawing);
      for (const message of inkMessages(drawing, 0)) expect(JSON.stringify(message).length).toBeLessThan(MAX_MESSAGE);
    }
  });

  it("says that lines were taken back with a message that has none", () => {
    const drawing = { paper: "p", lines: linesTo(3) };
    const shorter = { paper: "p", lines: linesTo(2) };
    expect(inkMessages(shorter, 2).reduce(withInk, drawing)).toEqual(shorter);
  });

  it("starts again on a new paper, and leaves out what comes after a gap", () => {
    const drawing = withInk(NO_DRAWING, { paper: "p", no: 0, lines: linesTo(3) });
    expect(withInk(drawing, { paper: "q", no: 0, lines: linesTo(1) })).toEqual({ paper: "q", lines: linesTo(1) });
    expect(withInk(drawing, { paper: "p", no: 5, lines: linesTo(1) })).toBe(drawing);
  });
});
