const ROOM_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const NEW_LENGTH = 5;
const SHORTEST = 4;
export const LONGEST_CODE = 8;

const ZEROS = ["٠", "۰"] as const;

// what: a code as somebody typed it, in capitals, without spaces and with Latin digits.
export const tidyCode = (text: string) =>
  text
    .replaceAll(/\s/g, "")
    .replaceAll(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - ZEROS[0].charCodeAt(0)))
    .replaceAll(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - ZEROS[1].charCodeAt(0)))
    .toUpperCase();

export const newCode = (random: () => number) =>
  Array.from({ length: NEW_LENGTH }, () => ROOM_LETTERS.charAt(Math.floor(random() * ROOM_LETTERS.length))).join("");

export const isCode = (text: string) =>
  text.length >= SHORTEST && text.length <= LONGEST_CODE && /^[A-Z\d]+$/.test(text);

export const KEY_LENGTH = 4;

// what: the number that a host may put on the door of a game.
export const isKey = (text: string) => text.length === KEY_LENGTH && /^\d+$/.test(text);

// why: on a television O looks like 0 and I looks like 1, so either of them leads to the same game.
export const keyOf = (code: string) => code.replaceAll("O", "0").replaceAll("I", "1");
