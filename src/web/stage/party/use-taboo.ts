import { lastGiven, type TabooView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useAct, useTable, useView } from "#web/table/use-table.ts";
import { useSinglePress } from "#web/ui/use-single-press.ts";

export const useTaboo = ({ id, card, said, no, speaker, judge }: TabooView) => {
  const { now } = useTable();
  const { people } = useView();
  const act = useAct();
  // why: a double tap would give the next word to the same person before anyone has read it.
  const pressOnce = useSinglePress();
  const tapOn = (word: string) => ({ game: id, card: word, at: now() });
  const current = card?.id ?? "";

  const got = (person: string) =>
    pressOnce(() => {
      playCue("right");
      void act({ type: "gotWord", ...tapOn(current), person });
    });
  const pass = () =>
    pressOnce(() => {
      playCue("tap");
      void act({ type: "passWord", ...tapOn(current) });
    });
  const ban = (word: string) =>
    pressOnce(() => {
      playCue("wrong");
      void act({ type: "banWord", ...tapOn(word) });
    });
  return {
    guessers: people.filter(person => !person.isGone && person.id !== speaker && person.id !== judge),
    lastGot: lastGiven(said),
    start: () => pressOnce(() => void act({ type: "describe", game: id, no })),
    take: () => pressOnce(() => void act({ type: "takeCard", game: id, no })),
    got,
    pass,
    banCurrent: () => ban(current),
    ban,
  };
};
