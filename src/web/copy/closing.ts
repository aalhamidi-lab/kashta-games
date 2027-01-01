import type { ClosingView, PersonView, Segment } from "#game/index.ts";
import type { Trouble } from "#protocol/review.ts";
import { arabicNumber, counted, PLAYERS, POINTS } from "#web/copy/arabic.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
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
    return { winners, caption: "بدون نقاط هالمرة", title: "الفايز اللمّة كلها", detail: "" };
  }
  const names = inWords(winners.map(({ name }) => name));
  const points = counted(first.points, POINTS);
  if (winners.length === 1) return { winners, caption: "المركز الأول في اللمّة", title: names, detail: points };
  if (winners.length > mostNamed) {
    const detail = `${counted(winners.length, PLAYERS)}، ولكل واحد ${points}`;
    return { winners, caption: "المركز الأول في اللمّة", title: "تعادل!", detail };
  }
  return names.length > LONGEST_TITLE
    ? { winners, caption: "المركز الأول في اللمّة", title: "تعادل!", detail: `${names}، ولكل واحد ${points}` }
    : { winners, caption: "المركز الأول بالتعادل", title: names, detail: `لكل واحد ${points}` };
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
    return { mark, title: `تقييمكم ${mark} من ١٠`, note: favouriteText(favourites) };
  }
  if (isOnePhone) return { mark: "؟", title: "تقييمكم لـ«ملح اللمّة»", note: "اتفقوا على رقم واحد من ١٠" };
  const total = rated.length + waiting.length;
  const title = rated.length === 0 ? "ننتظر تقييمكم" : `قيّم ${arabicNumber(rated.length)} من ${arabicNumber(total)}`;
  return { mark: "؟", title, note: "والمتوسط يطلع إذا قيّم الكل" };
};

export const OPENING_CALL = "وش بيطلع؟";

const CALLS = {
  nobody: { phone: "مدير اللمّة يختار لكم صندوق", screen: "وش في الصندوق؟ مدير اللمّة يختار واحد" },
  one: { phone: "ننتظر اختيار الفايز", screen: "وش في الصندوق؟ الاختيار للفايز" },
  several: { phone: "ننتظر واحد من الفايزين يختار", screen: "وش في الصندوق؟ أول فايز يضغط يختار عن الباقين" },
};

const callFor = (people: PersonView[]) => {
  const { winners } = winnerWords(people);
  if (winners.length === 0) return CALLS.nobody;
  return winners.length === 1 ? CALLS.one : CALLS.several;
};

const WON_CALL = "جائزة الفايز!";

export const screenBoxCall = (isOpen: boolean, people: PersonView[]) => (isOpen ? WON_CALL : callFor(people).screen);

export const boxCall = ({ box, canOpen }: ClosingView, people: PersonView[], me: string | null) => {
  if (box !== null) return WON_CALL;
  const { winners } = winnerWords(people);
  if (!canOpen) return callFor(people).phone;
  const isMine = winners.length === 0 || winners.some(({ id }) => id === me);
  // why: there is one prize, and two who share the first place may otherwise wait for a box each.
  if (isMine) return winners.length > 1 ? "أول فايز يضغط يختار عن الباقين!" : "اختر صندوق من الثلاثة!";
  return winners.some(({ isHere }) => isHere) ? "الاختيار من جوال الفايز، أو افتحه أنت" : "اسأل الفايز، وافتح الصندوق";
};
