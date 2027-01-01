import {
  ARTIST_POINTS,
  BELIEVED_POINTS,
  CAUGHT_POINTS,
  CLUE_POINTS,
  DESCRIBED_POINTS,
  DIAL_ZONES,
  FIND_POINTS,
  FOOLED_POINTS,
  FOUND_ALL_POINTS,
  FULL_POINTS,
  GIVER_POINTS,
  HIT_POINTS,
  JUDGED_POINTS,
  KNOWN_POINTS,
  LAST_LETTER_POINTS,
  LATER_LINE_POINTS,
  LATER_SKETCH_POINTS,
  LAUGH_POINTS,
  LETTER_POINTS,
  MAX_RATING,
  MIN_WORD_POINTS,
  MOST_ARTIST_POINTS,
  MOST_GIVER_POINTS,
  NEAR_POINTS,
  PASS_POINTS,
  RECALL_POINTS,
  SAFE_POINTS,
  SKETCH_POINTS,
  START_PURSE,
  SURE_POINTS,
  TRUTH_POINTS,
  UNCAUGHT_POINTS,
  type GameView,
  type Segment,
} from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { isAlone } from "#web/table/one-phone.ts";

export interface PointRule {
  points: string;
  text: string;
  isLoss?: boolean;
}

export interface Scoring {
  rules: PointRule[];
  // what: the same in a few words, for the head of a question while it is played.
  brief: string;
}

const gives = (points: number, text: string): PointRule => ({ points: arabicNumber(points), text });
const takes = (points: number, text: string): PointRule => ({ points: `–${arabicNumber(points)}`, text, isLoss: true });

const NONE: Scoring = { rules: [], brief: "" };

const full = arabicNumber(FULL_POINTS);
const EACH: Scoring = { rules: [gives(FULL_POINTS, "لكل واحد جاوب صح")], brief: `كل من جاوب صح ${full}` };
const FIRST: Scoring = {
  rules: [gives(FULL_POINTS, "لأول واحد يجاوب صح، والباقين ما ياخذون شي")],
  brief: `لأول صح بس ${full}`,
};
const orderedOf = (first: string, later: string): Scoring => ({
  rules: [gives(FULL_POINTS, first), gives(LATER_LINE_POINTS, later)],
  brief: `الأول ${full}، وكل صح بعده ${arabicNumber(LATER_LINE_POINTS)}`,
});
const RATED: Scoring = {
  rules: [{ points: `من ${arabicNumber(MAX_RATING)}`, text: "حسب تقييم الربع" }],
  brief: `الدرجة من ${arabicNumber(MAX_RATING)}`,
};
const huntOf = (target: string): Scoring => ({
  rules: [gives(HIT_POINTS, `لكل ${target} صح`), takes(HIT_POINTS, `لكل ${target} غلط، وما تنزل عن صفر`)],
  brief: `الصح ${arabicNumber(HIT_POINTS)}، والغلط يخصم ${arabicNumber(HIT_POINTS)}`,
});

const LESS_BY_LETTER = takes(1, `عن كل حرف انكشف، وما تنزل عن ${arabicNumber(MIN_WORD_POINTS)}`);

const AMONG_PHONES: Record<Segment, Scoring> = {
  idle: NONE,
  closing: NONE,
  same: NONE,
  hello: NONE,
  kind: NONE,
  titles: NONE,
  quiz: EACH,
  verse: EACH,
  fast: FIRST,
  line: orderedOf("لأول واحد يرتبه صح", "لكل واحد رتبه صح بعده"),
  land: orderedOf("لأول واحد يرتبها صح", "لكل واحد رتبها صح بعده"),
  balloons: huntOf("بالون"),
  whack: huntOf("ضربة"),
  talk: RATED,
  story: RATED,
  wisdom: RATED,
  poll: {
    rules: [{ points: `من ${arabicNumber(MAX_RATING)}`, text: "للي يقول ليش، حسب تقييم الربع" }],
    brief: `«ليش؟» من ${arabicNumber(MAX_RATING)}`,
  },
  mates: { rules: [gives(FULL_POINTS, "لكل واحد توقّع صح")], brief: `كل توقع صح ${full}` },
  // why: these two say all the time what the answer is worth right now, so their head has nothing to add.
  word: {
    rules: [gives(FULL_POINTS, "لأول واحد يكتبها صح، والباقين ما ياخذون شي"), LESS_BY_LETTER],
    brief: "",
  },
  prophet: {
    rules: [
      gives(CLUE_POINTS[0], "لكل واحد عرفه من أول تلميح"),
      { points: CLUE_POINTS.slice(1).map(arabicNumber).join(" ثم "), text: "كل ما طلع تلميح زيادة" },
    ],
    brief: "",
  },
  globe: {
    rules: [gives(FULL_POINTS, "لكل واحد صاب الدولة"), gives(NEAR_POINTS, "لكل واحد اختار دولة قريبة منها")],
    brief: `الدولة ${full}، والقريبة منها ${arabicNumber(NEAR_POINTS)}`,
  },
  dish: {
    rules: [gives(LETTER_POINTS, "لكل حرف صح"), gives(LAST_LETTER_POINTS, "زيادة للي يكمّل الكلمة")],
    brief: `الحرف ${arabicNumber(LETTER_POINTS)}، وآخر حرف ${arabicNumber(LAST_LETTER_POINTS)} زيادة`,
  },
  recall: {
    rules: [gives(RECALL_POINTS, "لكل صورة صح"), takes(RECALL_POINTS, "لكل صورة غلط، وما تنزل عن صفر")],
    brief: `الصح ${arabicNumber(RECALL_POINTS)}، والغلط يخصم ${arabicNumber(RECALL_POINTS)}`,
  },
  search: {
    rules: [gives(FIND_POINTS, "لكل كلمة تلقاها"), gives(FOUND_ALL_POINTS, "زيادة لأول واحد يلقاها كلها")],
    brief: `الكلمة ${arabicNumber(FIND_POINTS)}، وأول من يكمّلها ${arabicNumber(FOUND_ALL_POINTS)} زيادة`,
  },
  sure: {
    rules: [
      gives(START_PURSE, "تبدأ فيها الجولة"),
      { points: SURE_POINTS.map(arabicNumber).join(" أو "), text: "تختارها: الصح يزيدك إياها، والغلط يخصمها" },
    ],
    brief: "الصح يزيدك، والغلط يخصم",
  },
  outsider: {
    rules: [
      gives(CAUGHT_POINTS, "لكل واحد كشف اللي برا"),
      gives(UNCAUGHT_POINTS, "للي برا إذا ما انكشف"),
      gives(KNOWN_POINTS, "للي برا إذا عرف الكلمة"),
    ],
    brief: `اللي يكشفه ${arabicNumber(CAUGHT_POINTS)}، وهو ${arabicNumber(UNCAUGHT_POINTS)} إذا سلم`,
  },
  taboo: {
    rules: [gives(DESCRIBED_POINTS, "للي يوصف عن كل كلمة"), gives(DESCRIBED_POINTS, "لأول واحد يعرفها")],
    brief: `${arabicNumber(DESCRIBED_POINTS)} للي وصفها، و${arabicNumber(DESCRIBED_POINTS)} للي عرفها`,
  },
  bomb: {
    rules: [gives(PASS_POINTS, "لكل جواب صح"), gives(SAFE_POINTS, "لكل واحد ما انفجرت عنده")],
    brief: `الجواب ${arabicNumber(PASS_POINTS)}، واللي يسلم ${arabicNumber(SAFE_POINTS)}`,
  },
  bluff: {
    rules: [gives(TRUTH_POINTS, "إذا اخترت الجواب الصحيح"), gives(FOOLED_POINTS, "عن كل واحد صدّق جوابك")],
    brief: `الصحيح ${arabicNumber(TRUTH_POINTS)}، وعن كل من صدّقك ${arabicNumber(FOOLED_POINTS)}`,
  },
  funny: {
    rules: [gives(LAUGH_POINTS, "عن كل واحد اختار تكملتك")],
    brief: `عن كل صوت ${arabicNumber(LAUGH_POINTS)}`,
  },
  tale: {
    rules: [gives(JUDGED_POINTS, "لكل حكم صح"), gives(BELIEVED_POINTS, "للي سولف عن كل واحد حكمه غلط")],
    brief: `الحكم الصح ${arabicNumber(JUDGED_POINTS)}، وللي سولف ${arabicNumber(BELIEVED_POINTS)} عن كل غلط`,
  },
  sketch: {
    rules: [
      { points: SKETCH_POINTS.map(arabicNumber).join(" ثم "), text: "لأول ثلاثة يعرفونها، بالترتيب" },
      gives(LATER_SKETCH_POINTS, "لكل واحد يعرفها بعدهم"),
      gives(ARTIST_POINTS, `للرسام عن كل واحد عرفها، وأكثرها ${arabicNumber(MOST_ARTIST_POINTS)}`),
    ],
    brief: `الأول ${full}، والرسام ${arabicNumber(ARTIST_POINTS)} عن كل من عرفها`,
  },
  dial: {
    rules: [
      { points: DIAL_ZONES.map(({ points }) => arabicNumber(points)).join(" أو "), text: "حسب قربك من النجمة" },
      gives(GIVER_POINTS, `لصاحب الكلمة عن كل واحد قرّب، وأكثرها ${arabicNumber(MOST_GIVER_POINTS)}`),
    ],
    brief: `الأقرب ${full}، وصاحب الكلمة ${arabicNumber(GIVER_POINTS)} عن كل من قرّب`,
  },
};

// why: on one phone the answers are said out loud, and the host gives the points by pressing a name.
const firstAloud = (says: string): Scoring => ({
  rules: [gives(FULL_POINTS, `لأول واحد ${says} صح`)],
  brief: `أول صح ${full}`,
});
const AGREED: Scoring = {
  rules: [{ points: `من ${arabicNumber(MAX_RATING)}`, text: "الدرجة اللي تتفقون عليها" }],
  brief: RATED.brief,
};
// why: whoever plays after the others has nobody to be faster than, so everyone gets the extra.
const ALL_FOUND: Scoring = {
  rules: [gives(FIND_POINTS, "لكل كلمة تلقاها"), gives(FOUND_ALL_POINTS, "زيادة لكل واحد يلقاها كلها")],
  brief: `الكلمة ${arabicNumber(FIND_POINTS)}، واللي يكمّلها ${arabicNumber(FOUND_ALL_POINTS)} زيادة`,
};
const ALOUD: Partial<Record<Segment, Scoring>> = {
  search: ALL_FOUND,
  sketch: {
    rules: [gives(FULL_POINTS, "لأول واحد يعرفها"), gives(ARTIST_POINTS, "للرسام إذا انعرفت")],
    brief: `أول من يعرفها ${full}، والرسام ${arabicNumber(ARTIST_POINTS)}`,
  },
  fast: firstAloud("يقولها"),
  word: { rules: [gives(FULL_POINTS, "لأول واحد يقولها صح"), LESS_BY_LETTER], brief: "" },
  line: firstAloud("يقوله"),
  land: firstAloud("يقولها"),
  recall: { rules: [gives(FULL_POINTS, "للي تذكّر أكثر من غيره")], brief: `أكثر واحد تذكّر ${full}` },
  talk: AGREED,
  story: AGREED,
  wisdom: AGREED,
  poll: AGREED,
};

// what: where the points of a segment come from, each way of playing it.
export const eveningScoring = (segment: Segment, isOnePhone: boolean) =>
  (isOnePhone ? ALOUD[segment] : undefined) ?? AMONG_PHONES[segment];

// why: with nobody else at the table there is no one to rate the answer.
export const scoringFor = (segment: Segment, view: Pick<GameView, "people" | "isOnePhone">) =>
  segment === "poll" && isAlone(view) ? NONE : eveningScoring(segment, view.isOnePhone);
