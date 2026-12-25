import {
  LAST_LETTER_POINTS,
  LETTER_POINTS,
  MOST_PINCHES,
  type DishView,
  type LetterTry,
  type PersonView,
} from "#game/index.ts";
import { counted, PINCHES, POINTS } from "#web/copy/arabic.ts";
import { namesOf } from "#web/stage/awards.ts";
import type { VerdictWords } from "#web/stage/verdict-words.ts";

const lastTry = ({ tries }: Pick<DishView, "tries">) => tries[tries.length - 1];

export const tasteWords = ({ person, letter, isRight }: LetterTry, people: PersonView[]) => {
  const [name = ""] = namesOf(people, [person ?? ""]);
  if (letter === null) return `${name}: خلص الوقت، رشة ملح!`;
  return isRight
    ? `${name}: «${letter}» صح! ${counted(LETTER_POINTS, POINTS)}`
    : `${name}: «${letter}» مو فيها، رشة ملح!`;
};

export const pinchesLeft = (pinches: number) => {
  const left = MOST_PINCHES - pinches;
  if (left === 0) return "مالحة!";
  return left === 1 ? "رشة وحدة وتخرب!" : `باقي ${counted(left, PINCHES)} وتخرب`;
};

export const dishWords = (ask: DishView, people: PersonView[]): VerdictWords => {
  if (ask.isCooked) {
    const [name] = namesOf(people, [lastTry(ask)?.person ?? ""]);
    const detail = name === undefined ? "" : `آخر حرف من ${name}، وعليه ${counted(LAST_LETTER_POINTS, POINTS)} زيادة`;
    return { mood: "cheer", title: "ضبطت الطبخة!", detail };
  }
  const detail = `الكلمة: ${ask.cells.join("")}`;
  return ask.pinches >= MOST_PINCHES
    ? { mood: "oops", title: "مالحة!", detail }
    : { mood: "hello", title: "انكشفت الكلمة", detail };
};
