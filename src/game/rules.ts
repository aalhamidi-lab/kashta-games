import type { ChoiceKind, PuzzleKind, RoundKind, Segment, TalkDeck } from "#game/types.ts";

// what: a contest has a right answer to find. In a share everyone brings something of their own.
export const CONTESTS: readonly Segment[] = ["quiz", "fast", "balloons", "globe", "verse", "word", "line"];
export const SHARES: readonly Segment[] = ["talk", "story", "wisdom", "kind", "poll"];
export const PLAYABLE: readonly Segment[] = [...CONTESTS, ...SHARES];
export const SEGMENTS: readonly Segment[] = [...PLAYABLE, "idle", "closing"];

// why: the owner took these out, and can bring each one back from their page.
export const REMOVED_AT_FIRST: readonly Segment[] = ["poll", "wisdom", "kind", "story"];

// what: the removed segments with one more, or null when that would leave nothing to play.
export const withRemoved = (removed: readonly Segment[], segment: Segment) => {
  const next = PLAYABLE.filter(name => name === segment || removed.includes(name));
  return next.length === PLAYABLE.length ? null : next;
};

const UNSCORED: ReadonlySet<Segment> = new Set(["kind", "poll", "idle", "closing"]);
export const isScored = (segment: Segment) => !UNSCORED.has(segment);

const TALK_DECKS: readonly Segment[] = ["talk", "story", "wisdom", "kind"] satisfies TalkDeck[];
const CHOICE_KINDS: readonly Segment[] = ["quiz", "verse", "poll", "fast"] satisfies ChoiceKind[];
const PUZZLE_KINDS: readonly Segment[] = ["word", "line", "balloons", "globe"] satisfies PuzzleKind[];

export const isTalkDeck = (segment: Segment): segment is TalkDeck => TALK_DECKS.includes(segment);
export const isChoiceKind = (segment: Segment): segment is ChoiceKind => CHOICE_KINDS.includes(segment);
export const isPuzzleKind = (segment: Segment): segment is PuzzleKind => PUZZLE_KINDS.includes(segment);
export const isRoundKind = (segment: Segment): segment is RoundKind => isChoiceKind(segment) || isPuzzleKind(segment);

export const FACES = 16;
export const MAX_NAME = 30;
export const MAX_RATING = 10;

export const FULL_POINTS = 10;
export const MIN_WORD_POINTS = 4;
export const LATER_LINE_POINTS = 5;
export const NEAR_POINTS = 3;

export const QUIZ_OPTIONS = 4;
export const FAST_OPTIONS = 6;
export const WORD_TRIES = 3;
export const PUZZLES_PER_ROUND = 5;

export const SKIES_PER_ROUND = 3;
export const LANES = 3;
export const POP_POINTS = 2;

// why: with one phone for the whole table, whatever needs a finger each has to go around.
export const takesTurns = (people: number, phones: number) => phones < 2 && people > phones;

export const COUNTDOWN_MS = 3000;
export const LEAD_MS = 1200;
// why: the phone has to reach the next person before their balloons rise.
export const HANDOVER_MS = 8000;
export const LETTER_MS = 6000;
export const REVEAL_MS = 6000;
export const PUZZLE_REVEAL_MS = 8000;

// why: a tap may be on its way over a weak connection when the question closes. It still counts by its own time.
export const SETTLE_MS = 700;
