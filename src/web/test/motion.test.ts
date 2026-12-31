import { describe, expect, it } from "vitest";

// what: what a slow phone and an old television can move. The width is that of the bars, which stand on nothing else.
const CHEAP = new Set([
  "transform",
  "opacity",
  "visibility",
  "filter",
  "background",
  "width",
  "animation-timing-function",
]);

const sheets = Object.entries(
  import.meta.glob<string>("../**/*.css", { query: "?raw", import: "default", eager: true })
).map(([file, css]) => ({ file, css }));

const movedBy = (css: string) =>
  [...css.matchAll(/@keyframes [\w-]+ \{(?<frames>(?:[^{}]*\{[^{}]*\})*)\s*\}/g)].flatMap(({ groups }) =>
    [...(groups?.frames ?? "").matchAll(/^\s+(?<name>[a-z-]+):/gm)].map(found => found.groups?.name ?? "")
  );

describe("motion", () => {
  it("moves only what costs little to draw", () => {
    const costly = sheets.flatMap(({ file, css }) =>
      movedBy(css)
        .filter(name => !CHEAP.has(name))
        .map(name => `${file}: ${name}`)
    );
    expect(sheets.flatMap(({ css }) => movedBy(css)).length).toBeGreaterThan(100);
    expect(costly).toEqual([]);
  });

  it("never lets the curtain or the salt come between a finger and a button", () => {
    for (const name of ["../ui/curtain.module.css", "../ui/grains.module.css"]) {
      expect(sheets.find(({ file }) => file === name)?.css).toContain("pointer-events: none");
    }
  });
});
