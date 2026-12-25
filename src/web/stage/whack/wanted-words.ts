import type { Head } from "#game/index.ts";
import { FACE_NAMES } from "#web/copy/faces.ts";

export const nameOf = ({ name, face }: Head) => name ?? FACE_NAMES[face] ?? "";

// why: a name of two or three words gets smaller letters, or it would push the pots under the host's bar.
const LONG_FROM = 12;
export const isLong = (name: string) => name.length >= LONG_FROM;

// what: whom to hit, as this reader is told. Whoever finds themselves on the sign has to hit themselves.
export const wantedName = (head: Head, reader: string | null) =>
  reader !== null && head.person === reader ? "نفسك!" : nameOf(head);
