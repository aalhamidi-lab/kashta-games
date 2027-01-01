import {
  CONTESTS,
  FAREWELLS,
  GAMES,
  isPartyKind,
  isScored,
  SHARES,
  WARMUPS,
  type RoundKind,
  type Segment,
} from "#game/index.ts";
import type { CountedNoun } from "#web/copy/arabic.ts";

export type Group = "warmups" | "contests" | "games" | "shares";
export const GROUPS: readonly Group[] = ["warmups", "contests", "games", "shares"];

// what: where a list of segments may put one. The newest stand apart, and the others go as an evening does.
export type Shelf = Group | "new" | "ending";

// why: nothing is new to people before the site has spread. A segment that comes after that goes here for a while.
export const NEW_SEGMENTS: readonly Segment[] = [];

const without = (segments: readonly Segment[], left: readonly Segment[]) =>
  segments.filter(segment => !left.includes(segment));

const SHELVES: { group: Shelf; all: readonly Segment[] }[] = [
  { group: "new", all: NEW_SEGMENTS },
  { group: "warmups", all: without(WARMUPS, NEW_SEGMENTS) },
  { group: "contests", all: without(CONTESTS, NEW_SEGMENTS) },
  { group: "games", all: without(GAMES, NEW_SEGMENTS) },
  { group: "shares", all: without(SHARES, NEW_SEGMENTS) },
  { group: "ending", all: [...FAREWELLS, "closing"] },
];

export const groupsWithout = (removed: readonly Segment[]) =>
  SHELVES.map(({ group, all }) => ({ group, segments: without(all, removed) })).filter(
    ({ segments }) => segments.length > 0
  );

export const groupOf = (segment: Segment): Group | "ending" => {
  if (WARMUPS.includes(segment)) return "warmups";
  if (CONTESTS.includes(segment)) return "contests";
  if (GAMES.includes(segment)) return "games";
  return SHARES.includes(segment) ? "shares" : "ending";
};

export const GROUP_NAME: Record<Shelf | "removed", string> = {
  new: "فقرات جديدة",
  warmups: "تعارف",
  contests: "مسابقات",
  games: "ألعاب",
  shares: "سوالف",
  ending: "ختام",
  removed: "فقرات محذوفة",
};

export const GROUP_NOTE: Record<Shelf, string> = {
  new: "آخر ما انضاف للعبة، جرّبوها",
  warmups: "للي توّهم يعرفون بعض، وللي يحسبون إنهم يعرفون بعض",
  contests: "اللي يعرف الجواب ياخذ النقاط",
  games: "ما تحتاج معلومات، بس حيلة وسرعة وضحك",
  shares: "كل واحد بكلامه، والنقاط من تقييم الربع أو تصويتهم",
  ending: "آخر السهرة، قبل ما تقومون",
};

export const UNSCORED = "بدون نقاط";

// what: tells everyone, before a segment starts, what sort it is and where its points come from.
export const segmentSort = (segment: Segment) => {
  if (CONTESTS.includes(segment)) return "مسابقة";
  if (GAMES.includes(segment)) return "لعبة";
  if (FAREWELLS.includes(segment)) return "ختام السهرة";
  if (WARMUPS.includes(segment)) return isScored(segment) ? "تعارف بنقاط" : `تعارف ${UNSCORED}`;
  if (!isScored(segment)) return `سوالف ${UNSCORED}`;
  return isPartyKind(segment) ? "سوالف بتصويت الربع" : "سوالف بتقييم الربع";
};

export const SEGMENT_NAME: Record<Segment, string> = {
  same: "أنا بعد!",
  hello: "حيّ من جانا",
  mates: "تعرّف على ربعك",
  talk: "اسحب وسولف",
  quiz: "المسابقة",
  fast: "أسرع إجابة",
  dish: "لا تملّحها!",
  sure: "من الرابح الأكبر؟",
  balloons: "افقع البالون",
  whack: "اجلد ربعك",
  globe: "وين الدولة؟",
  word: "تخمين الكلمة",
  line: "رتّب البيت",
  land: "ربوع بلادي",
  prophet: "من النبي؟",
  recall: "تذكّر",
  search: "وين الكلمة؟",
  outsider: "برا السالفة",
  taboo: "قول بس لا تقول",
  bomb: "القنبلة",
  bluff: "مشّها عليهم!",
  sketch: "ارسمها!",
  dial: "قرّبت!",
  verse: "أكمل الآية",
  story: "قصة وعبرة",
  poll: "وش تسوي لو؟",
  funny: "ضحّكنا!",
  tale: "صدق ولا هياط؟",
  kind: "كلمة طيبة",
  wisdom: "حكمة ومعنى",
  idle: "استراحة",
  titles: "ألقاب اللمّة",
  closing: "التتويج",
};

export const SEGMENT_TEASER: Record<Segment, string> = {
  same: "جملة تطلع للكل، ونشوف مين مثل مين",
  hello: "قل اسمك، وجاوب على بطاقة عنك بجملة",
  mates: "سؤال عن واحد منكم، والباقين يتوقعون جوابه",
  talk: "موضوع يطلع لك، وتسولف عنه والربع يقيّمون",
  quiz: "سؤال للكل، والصح بعشر نقاط",
  fast: "أول واحد يجاوب صح ياخذ النقاط",
  dish: "خمّن الكلمة المخفية حرف حرف، وكل غلطة رشة ملح",
  sure: "قل كم ثقتك من جوابك قبل ما تشوف السؤال",
  balloons: "بالونات عليها كلمات، افقع اللي تناسب الموضوع بس",
  whack: "وجوهكم تطلع من القدور، اجلد المطلوب بس",
  globe: "لفّ الكرة الأرضية واضغط الدولة المطلوبة",
  word: "تلميح وحروف تنكشف وحدة وحدة",
  line: "بيت شعر مخربط، ورتّبه قبل غيرك",
  land: "حروف مكان من بلادنا مخربطة، رتّبها قبل غيرك",
  prophet: "تلميحات تنكشف وحدة وحدة، وكل ما عرفته أسرع زادت نقاطك",
  recall: "صور تطلع ثواني وتختفي، واختر اللي شفته",
  search: "كلمات مخفية بين الحروف، اسحب عليها قبل غيرك",
  outsider: "كلكم تعرفون السالفة إلا واحد، اكشفوه",
  taboo: "وصّل الكلمة لربعك بدون الكلمات الممنوعة",
  bomb: "جاوب صح ومرّرها، قبل ما تنفجر عندك",
  bluff: "سؤال غريب، واكتب جواب من راسك، وشف مين يصدّقه",
  sketch: "كلمة ترسمها بإصبعك، والباقين يسابقون يعرفونها",
  dial: "نجمة مخفية، وكلمة وحدة تدلّ ربعك على مكانها",
  verse: "جزء من آية، واختر تكملتها الصحيحة",
  story: "قصة ترويها وتقول وش العبرة منها",
  funny: "موقف ناقص، كمّله من راسك والربع يختارون الأطرف",
  tale: "سالفة تقولها صدق أو من راسك، والربع يحكمون",
  poll: "موقف محرج، وواحد منكم يقول ليش",
  kind: "يطلع لك واحد من الربع، قل فيه كلمة طيبة",
  wisdom: "حكمة أو مثل، اشرحها بأسلوبك",
  idle: "سوالف وقهوة لين يجي الدور",
  titles: "لقب لكل واحد منكم، على اللي سوّاه الليلة",
  closing: "نتوّج الفايز ويفتح صندوقه، وتقيّمون اللعبة من ١٠",
};

const QUESTION: CountedNoun = { one: "سؤال واحد", two: "سؤالين", few: "أسئلة", many: "سؤال" };

export const ROUND_ITEM: Record<RoundKind, CountedNoun> = {
  same: { one: "جملة وحدة", two: "جملتين", few: "جمل", many: "جملة" },
  mates: QUESTION,
  quiz: QUESTION,
  verse: QUESTION,
  fast: QUESTION,
  sure: QUESTION,
  globe: QUESTION,
  poll: { one: "موقف واحد", two: "موقفين", few: "مواقف", many: "موقف" },
  dish: { one: "كلمة وحدة", two: "كلمتين", few: "كلمات", many: "كلمة" },
  word: { one: "كلمة وحدة", two: "كلمتين", few: "كلمات", many: "كلمة" },
  line: { one: "بيت واحد", two: "بيتين", few: "أبيات", many: "بيت" },
  land: { one: "مكان واحد", two: "مكانين", few: "أماكن", many: "مكان" },
  prophet: QUESTION,
  recall: { one: "مجموعة وحدة", two: "مجموعتين", few: "مجموعات", many: "مجموعة" },
  search: { one: "شبكة وحدة", two: "شبكتين", few: "شبكات", many: "شبكة" },
  balloons: { one: "موضوع واحد", two: "موضوعين", few: "مواضيع", many: "موضوع" },
  whack: { one: "جولة وحدة", two: "جولتين", few: "جولات", many: "جولة" },
};
