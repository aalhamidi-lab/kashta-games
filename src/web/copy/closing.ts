import type { ClosingView, PersonView, Segment } from "#game/index.ts";
import type { Trouble } from "#protocol/review.ts";
import { arabicNumber, counted, PLAYERS, POINTS } from "#web/copy/arabic.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import type { Step } from "#web/poster/podium.ts";
import { inWords } from "#web/stage/awards.ts";
import { isWinner, standings } from "#web/stage/results/standings.ts";

export const TROUBLE_TEXT: Record<Trouble, string> = {
  none: "ولا شي",
  joining: "دخول اللاعبين",
  choosing: "اختيار الفقرات",
  points: "توزيع النقاط",
  time: "الوقت",
  sound: "الصوت",
  screen: "شاشة التلفزيون",
  network: "النت",
};

const LONGEST_TITLE = 18;

// what: who won the whole evening, in words that fit one winner, several, or none.
export const winnerWords = (people: PersonView[], mostNamed = Infinity) => {
  const winners = standings(people)
    .filter(isWinner)
    .map(({ person }) => person);
  const [first] = winners;
  if (first === undefined) {
    return { winners, caption: "سهرة بدون نقاط", title: "الفايز اللمّة كلها", detail: "" };
  }
  const names = inWords(winners.map(({ name }) => name));
  const points = counted(first.points, POINTS);
  if (winners.length === 1) return { winners, caption: "المركز الأول في السهرة", title: names, detail: points };
  if (winners.length > mostNamed) {
    const detail = `${counted(winners.length, PLAYERS)}، ولكل واحد ${points}`;
    return { winners, caption: "المركز الأول في السهرة", title: "تعادل!", detail };
  }
  return names.length > LONGEST_TITLE
    ? { winners, caption: "المركز الأول في السهرة", title: "تعادل!", detail: `${names}، ولكل واحد ${points}` }
    : { winners, caption: "المركز الأول بالتعادل", title: names, detail: `لكل واحد ${points}` };
};

const PLACE_NAME = new Map([
  [2, "المركز الثاني"],
  [3, "المركز الثالث"],
]);

export const placeWords = (place: number, step: Step | undefined) => {
  if (place === 1 || step === undefined) return { caption: "والمركز الأول…", title: "من الفايز؟", detail: "" };
  const names = inWords(step.people.map(({ name }) => name));
  const points = counted(step.points, POINTS);
  return {
    caption: PLACE_NAME.get(place) ?? "",
    title: names,
    detail: step.people.length === 1 ? points : `لكل واحد ${points}`,
  };
};

const MOST_FAVOURITES = 2;

const favouriteText = (favourites: Segment[]) => {
  if (favourites.length === 0 || favourites.length > MOST_FAVOURITES) return "";
  return `وأحلى فقرة عندكم: ${inWords(favourites.map(segment => `«${SEGMENT_NAME[segment]}»`))}`;
};

// what: how the whole table rates the game: who is still to come, and then what it came to.
export const tableMarkWords = ({ average, rated, waiting, favourites }: ClosingView, isOnePhone: boolean) => {
  if (average !== null) {
    const mark = arabicNumber(average);
    return { mark, title: `عطيتوها ${mark} من ١٠`, note: favouriteText(favourites) };
  }
  if (isOnePhone) return { mark: "؟", title: "تقييمكم للعبة", note: "اتفقوا على رقم واحد من ١٠" };
  const total = rated.length + waiting.length;
  const title = rated.length === 0 ? "ننتظر تقييمكم" : `قيّم ${arabicNumber(rated.length)} من ${arabicNumber(total)}`;
  return { mark: "؟", title, note: "والمتوسط يطلع إذا قيّم الكل" };
};

export const boxCall = ({ box, canOpen }: ClosingView, people: PersonView[], me: string | null) => {
  if (box !== null) return "انفتحت الصناديق!";
  const { winners } = winnerWords(people);
  if (!canOpen) return winners.length === 0 ? "مدير اللعبة يختار لكم صندوق" : "ننتظر الفايز يختار صندوقه";
  if (winners.length === 0 || winners.some(({ id }) => id === me)) return "اختر صندوق من الثلاثة!";
  return winners.some(({ isHere }) => isHere) ? "الفايز يختار من جواله، أو افتح عنه" : "اسأل الفايز وافتح له صندوق";
};
