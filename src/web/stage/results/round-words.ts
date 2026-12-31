import type { GameView, PersonView, RoundKind, RoundView } from "#game/index.ts";
import { counted, POINTS } from "#web/copy/arabic.ts";
import { cutWords } from "#web/copy/laps.ts";
import { inWords, namesOf } from "#web/stage/awards.ts";
import { twinWords } from "#web/stage/same/same-words.ts";
import { leftText } from "#web/stage/sure/swing-words.ts";

const LONGEST_TITLE = 18;

const firstPlace = (segment: RoundKind, best: number) =>
  segment === "sure" ? leftText(best) : `المركز الأول في الجولة: ${counted(best, POINTS)}`;

export const roundWords = ({ gains, segment, ask }: RoundView, people: PersonView[], isHost: boolean) => {
  const best = Math.max(0, ...Object.values(gains));
  if (segment === "poll" && best === 0) {
    const detail = isHost ? "تبون جولة ثانية؟ وإلا اختر فقرة غيرها" : "المدير يختار وش بعدها";
    return { isWon: false, title: "خلصت المواقف", detail };
  }

  if (ask.kind === "same") return { isWon: false, ...twinWords(ask, people) };

  const winners = namesOf(
    people,
    Object.keys(gains).filter(id => gains[id] === best)
  );
  if (best === 0 || winners.length === 0) {
    return { isWon: false, title: "ولا أحد!", detail: "هالجولة بدون نقاط، نعوّضها باللي بعدها" };
  }
  const names = inWords(winners);
  const points = counted(best, POINTS);
  if (winners.length === 1) return { isWon: true, title: names, detail: firstPlace(segment, best) };
  return names.length > LONGEST_TITLE
    ? { isWon: true, title: "تعادل!", detail: `${names}، ولكل واحد ${points}` }
    : { isWon: true, title: names, detail: `المركز الأول بالتعادل، ولكل واحد ${points}` };
};

export const endWords = (view: GameView, round: RoundView, isHost: boolean) => {
  const cut = cutWords(view);
  if (cut === null) return { ...roundWords(round, view.people, isHost), isCut: false };
  return { ...cut, isWon: false, isCut: true };
};
