import type { LetterTry, PersonView } from "#game/index.ts";
import { tasteWords } from "#web/stage/dish/dish-words.ts";
import { useVerdictSound } from "#web/stage/use-verdict-sound.ts";

interface TasteProps {
  last: LetterTry;
  people: PersonView[];
}

// what: what the last letter did, read and heard before the next one is picked.
export const Taste = ({ last, people }: TasteProps) => {
  useVerdictSound(last.isRight ? "found" : "hello");
  return <span>{tasteWords(last, people)}</span>;
};
