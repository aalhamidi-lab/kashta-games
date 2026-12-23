import type { PersonView, RoundView } from "#game/index.ts";
import { counted, POINTS } from "#web/copy/arabic.ts";
import { inWords, namesOf } from "#web/stage/awards.ts";

export const roundWords = ({ gains, segment }: RoundView, people: PersonView[]) => {
  if (segment === "poll") return { isWon: false, title: "خلصت المواقف", detail: "المدير يختار الفقرة اللي بعدها" };

  const best = Math.max(0, ...Object.values(gains));
  const winners = namesOf(
    people,
    Object.keys(gains).filter(id => gains[id] === best)
  );
  if (best === 0 || winners.length === 0) {
    return { isWon: false, title: "ولا أحد!", detail: "هالجولة بدون نقاط، نعوّضها باللي بعدها" };
  }
  const detail =
    winners.length === 1 ? `بطل الجولة بـ${counted(best, POINTS)}` : `أبطال الجولة بـ${counted(best, POINTS)}`;
  return { isWon: true, title: inWords(winners), detail };
};
