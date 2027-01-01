import type { PartyKind } from "#game/party-types.ts";
import type { CalledFor, ChoiceKind, HuntKind, PuzzleKind, RoundKind, Segment, TalkDeck } from "#game/types.ts";

export const WARMUPS: readonly Segment[] = ["hello", "same", "mates"];

// what: a contest asks what one knows, a game how one plays with the others, and a share for something of one's own.
export const CONTESTS: readonly Segment[] = [
  "quiz",
  "fast",
  "verse",
  "prophet",
  "dish",
  "sure",
  "globe",
  "land",
  "word",
  "line",
  "balloons",
  "bomb",
];
export const GAMES: readonly Segment[] = ["whack", "bluff", "recall", "search", "outsider", "taboo", "sketch", "dial"];
export const SHARES: readonly Segment[] = ["poll", "talk", "story", "wisdom", "funny", "tale"];
export const FAREWELLS: readonly Segment[] = ["kind", "titles"];
export const PLAYABLE: readonly Segment[] = [...WARMUPS, ...CONTESTS, ...GAMES, ...SHARES, ...FAREWELLS];
// why: the titles are for what was played before, and there is nothing in them to be easy or hard.
export const LEVELLED: readonly Segment[] = PLAYABLE.filter(segment => segment !== "titles");
export const SEGMENTS: readonly Segment[] = [...PLAYABLE, "idle", "closing"];

// what: the removed segments with one more, or null when that would leave nothing to play.
export const withRemoved = (removed: readonly Segment[], segment: Segment) => {
  const next = PLAYABLE.filter(name => name === segment || removed.includes(name));
  return next.length === PLAYABLE.length ? null : next;
};

const UNSCORED: ReadonlySet<Segment> = new Set(["same", "hello", "kind", "titles", "idle", "closing"]);
export const isScored = (segment: Segment) => !UNSCORED.has(segment);

const TALK_DECKS: readonly Segment[] = ["hello", "talk", "story", "wisdom", "kind"] satisfies TalkDeck[];
const CHOICE_KINDS: readonly Segment[] = ["quiz", "verse", "poll", "fast"] satisfies ChoiceKind[];
const PUZZLE_KINDS: readonly Segment[] = [
  "word",
  "dish",
  "line",
  "balloons",
  "whack",
  "globe",
  "sure",
  "land",
  "prophet",
  "recall",
  "search",
] satisfies PuzzleKind[];

export const isTalkDeck = (segment: Segment): segment is TalkDeck => TALK_DECKS.includes(segment);
export const isChoiceKind = (segment: Segment): segment is ChoiceKind => CHOICE_KINDS.includes(segment);
export const isPuzzleKind = (segment: Segment): segment is PuzzleKind => PUZZLE_KINDS.includes(segment);
export const isHuntKind = (segment: Segment): segment is HuntKind => segment === "balloons" || segment === "whack";
export const isRoundKind = (segment: Segment): segment is RoundKind =>
  isChoiceKind(segment) || isPuzzleKind(segment) || segment === "same" || segment === "mates";

const PARTY_KINDS: readonly Segment[] = [
  "outsider",
  "taboo",
  "bomb",
  "bluff",
  "funny",
  "tale",
  "sketch",
  "dial",
] satisfies PartyKind[];
export const isPartyKind = (segment: Segment): segment is PartyKind => PARTY_KINDS.includes(segment);

export const FACES = 16;
export const MAX_NAME = 30;
export const MAX_RATING = 10;
export const HIGH_RATING = 8;

export const FULL_POINTS = 10;
export const MIN_WORD_POINTS = 4;
export const LATER_LINE_POINTS = 5;
export const NEAR_POINTS = 3;

export const QUIZ_OPTIONS = 4;
export const FAST_OPTIONS = 6;
export const WORD_TRIES = 3;
export const PUZZLES_PER_ROUND = 5;
export const POLLS_ALONE = 5;

export const DISHES_PER_ROUND = 3;
export const MOST_PINCHES = 7;
export const LETTER_POINTS = 2;
export const LAST_LETTER_POINTS = 5;
export const COOK_SECONDS = 20;
// why: with nothing open the first letters are blind guesses, and salt is all they bring.
export const OPEN_SHARE = 1 / 3;
// why: everyone looks at what a letter did before the next one is asked for theirs.
export const TASTE_MS = 1300;

export const SAMES_PER_ROUND = 8;
export const SAME_SECONDS = 20;
const HELLO_SECONDS = 20;
const WHY_SECONDS = 30;

export const secondsToTalk = (deck: CalledFor, { talkSeconds }: { talkSeconds: number }) => {
  if (deck === "hello") return HELLO_SECONDS;
  return deck === "poll" ? WHY_SECONDS : talkSeconds;
};

// why: a clue comes out every few seconds, and whoever names the prophet from fewer of them takes more.
export const CLUE_MS = 8000;
export const CLUE_POINTS = [10, 8, 6, 4] as const;
export const PROPHET_OPTIONS = 6;

// why: whoever picks everything must not win, so a wrong picture takes away what a right one gives.
export const RECALL_POINTS = 2;

export const SEARCHES_PER_ROUND = 3;
export const FIND_POINTS = 2;
export const FOUND_ALL_POINTS = 5;
// why: when everyone else has found all of the words, they wait this long for the last one and no longer.
export const LAST_ONE_MS = 20_000;

// why: with two at the table there is nobody to suspect, and nobody to judge.
export const FEWEST_AT_PARTY = 3;
export const OUTSIDER_OPTIONS = 6;
export const VOTE_SECONDS = 45;
export const GUESS_SECONDS = 25;
export const CAUGHT_POINTS = 5;
export const UNCAUGHT_POINTS = 10;
export const KNOWN_POINTS = 5;
// why: nobody can break the rules of a word that has only just come up, so such a press is about the word before it.
export const LATE_BAN_MS = 1000;
export const DESCRIBE_SECONDS = 60;
export const DESCRIBED_POINTS = 3;

export const BOMBS_PER_ROUND = 3;
export const FUSE_SECONDS = [25, 50] as const;
export const FROZEN_MS = 2000;
export const LEAST_HOLD_MS = 5000;
// why: with quick answers everyone would get that moment again and again, and it would never go off.
export const MOST_EXTRA_MS = 6000;
export const PASS_POINTS = 2;
export const SAFE_POINTS = 5;

export const BLUFFS_PER_ROUND = 3;
export const BLUFF_ANSWERS = 4;
export const WRITE_SECONDS = 60;
export const CHOOSE_SECONDS = 45;
export const TRUTH_POINTS = 5;
export const FOOLED_POINTS = 3;

export const FUNNIES_PER_ROUND = 3;
export const LAUGH_POINTS = 3;

export const TELL_SECONDS = 90;
export const JUDGE_SECONDS = 30;
export const JUDGED_POINTS = 5;
export const BELIEVED_POINTS = 3;

export const SKETCH_SECONDS = 80;
// why: the fourth and everyone after them get the same, or a big table would end with nothing to guess for.
export const SKETCH_POINTS = [10, 8, 6] as const;
export const LATER_SKETCH_POINTS = 5;
// why: whoever draws takes nothing from a drawing that nobody can read, and no more than whoever knew it first.
export const ARTIST_POINTS = 3;
export const MOST_ARTIST_POINTS = 9;
export const SKETCH_TRIES_SHOWN = 6;

export const HINT_SECONDS = 75;
export const AIM_SECONDS = 40;
// why: nobody hits one place out of a hundred, so what is near enough counts in full.
export const DIAL_ZONES = [
  { within: 5, points: 10 },
  { within: 10, points: 6 },
  { within: 15, points: 3 },
] as const;
export const TARGET_EDGE = 6;
export const GIVER_POINTS = 3;
export const MOST_GIVER_POINTS = 9;

export const HUNTS_PER_ROUND = 3;
export const HIT_POINTS = 2;
export const LANES = 3;
export const POTS = 9;
// why: the eyes are on the pots, so nobody comes up until a new sign has been read.
export const CALL_MS = 1500;

// why: everyone starts a round of `sure` with something in hand, so that the first question can already cost something.
export const START_PURSE = 20;
export const SURE_POINTS = [5, 10, 20] as const;
export type SurePoints = (typeof SURE_POINTS)[number];
export const LEAST_SURE = SURE_POINTS[0];
export const SURE_MS = 10_000;
export const CHOSEN_MS = 2500;
// why: on one phone there is nobody to read about, and the finger only has to leave the glass before the options come.
export const CHOSEN_ALONE_MS = 900;

// why: whoever has less than the least plays for that much anyway, or they would only watch from there on.
export const canPlayFor = (purse: number, points: number) => points === LEAST_SURE || points <= purse;

export const hasBoards = (segment: Segment) => isHuntKind(segment) || segment === "search";
export const boardsFor = (segment: Segment) => (segment === "search" ? SEARCHES_PER_ROUND : HUNTS_PER_ROUND);

// why: with one phone for the whole table, whatever needs a finger each has to go around.
const FINGERS_EACH: ReadonlySet<Segment> = new Set(["globe", "sure", "search"]);
export const needsFingers = (segment: Segment) => isHuntKind(segment) || FINGERS_EACH.has(segment);

// why: a name, a title and its reason have to be read, and the whole table is done within half a minute.
export const TITLE_MS = 3500;
export const LONGEST_TITLES_MS = 27_000;

export const COUNTDOWN_MS = 3000;
export const LEAD_MS = 1200;
// why: the phone has to reach the next person before their turn begins.
export const HANDOVER_MS = 8000;

// why: a page whose clock is wrong would otherwise count to a question from any number at all.
export const longestLead = (segment: Segment) => (needsFingers(segment) ? HANDOVER_MS : COUNTDOWN_MS);
export const LETTER_MS = 6000;
export const REVEAL_MS = 6000;
export const PUZZLE_REVEAL_MS = 8000;
// why: every ending of a verse says then which surah it is from, and that is four lines to read.
export const VERSE_REVEAL_MS = 12_000;
// why: the clock on the page counts the same pause that the server waits.
export const revealPause = (segment: RoundKind) => {
  if (segment === "verse") return VERSE_REVEAL_MS;
  return isPuzzleKind(segment) ? PUZZLE_REVEAL_MS : REVEAL_MS;
};

// why: what one person does in their own turn may still be on its way when the turn ends.
export const SETTLE_MS = 700;

// why: a slow phone may have been first, so the winner is named only once it had this long to say so.
export const TRAVEL_MS = 2000;
