import type { Segment } from "#game/index.ts";

const LOOKS = import.meta.glob<string>("./*.webp", { eager: true, query: "?url", import: "default" });

// what: the address of a real picture from inside a segment. `scripts/looks` takes them all again.
export const lookOf = (segment: Segment) => LOOKS[`./${segment}.webp`] ?? null;
