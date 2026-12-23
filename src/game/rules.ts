import type { ChoiceKind, PuzzleKind, RoundKind, Segment, TalkDeck } from "#game/types.ts";

export const SEGMENTS: readonly Segment[] = [
  "talk",
  "quiz",
  "fast",
  "word",
  "line",
  "verse",
  "story",
  "poll",
  "kind",
  "wisdom",
  "idle",
];

const TALK_DECKS: readonly Segment[] = ["talk", "story", "wisdom", "kind"] satisfies TalkDeck[];
const CHOICE_KINDS: readonly Segment[] = ["quiz", "verse", "poll", "fast"] satisfies ChoiceKind[];
const PUZZLE_KINDS: readonly Segment[] = ["word", "line"] satisfies PuzzleKind[];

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

export const QUIZ_OPTIONS = 4;
export const FAST_OPTIONS = 6;
export const WORD_TRIES = 3;
export const PUZZLES_PER_ROUND = 5;

export const COUNTDOWN_MS = 3000;
export const LEAD_MS = 1200;
export const LETTER_MS = 6000;
export const REVEAL_MS = 6000;
export const PUZZLE_REVEAL_MS = 8000;

// why: a tap may be on its way over a weak connection when the question closes. It still counts by its own time.
export const SETTLE_MS = 700;
