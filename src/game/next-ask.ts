import { newBalloons } from "#game/asks/balloons.ts";
import { newChoice } from "#game/asks/choice.ts";
import { newClue } from "#game/asks/clue.ts";
import { newDish } from "#game/asks/dish.ts";
import { newGlobe } from "#game/asks/globe.ts";
import { slotFor } from "#game/asks/in-turn.ts";
import { newLand } from "#game/asks/land.ts";
import { newLine } from "#game/asks/line.ts";
import { newMates } from "#game/asks/mates.ts";
import type { NewAsk } from "#game/asks/new-ask.ts";
import { newRecall } from "#game/asks/recall.ts";
import { newSame } from "#game/asks/same.ts";
import { newSearch } from "#game/asks/search.ts";
import { newSure } from "#game/asks/sure.ts";
import { newWhack } from "#game/asks/whack.ts";
import { newWord } from "#game/asks/word.ts";
import { guestsInOrder, isAfterGuest, isForAll, nextBoard } from "#game/boards.ts";
import type { Progress } from "#game/round-types.ts";
import { COUNTDOWN_MS, HANDOVER_MS, hasBoards, isPuzzleKind, LEAD_MS, needsFingers, SURE_MS } from "#game/rules.ts";
import type { Ask, Context, Game, RoundKind } from "#game/types.ts";

const newAsk = (game: Game, progress: Progress, context: Context): NewAsk | null => {
  const { segment } = progress;
  switch (segment) {
    case "word":
      return newWord(game, context);
    case "dish":
      return newDish(game, context);
    case "line":
      return newLine(game, context);
    case "land":
      return newLand(game, context);
    case "prophet":
      return newClue(game, context);
    case "recall":
      return newRecall(game, progress.no, context);
    case "search":
      return newSearch(game, slotFor(game, progress, context), context);
    case "balloons":
      return newBalloons(game, slotFor(game, progress, context), context);
    case "whack":
      return newWhack(game, slotFor(game, progress, context), context);
    case "globe":
      return newGlobe(game, slotFor(game, progress, context), context);
    case "sure":
      return newSure(game, slotFor(game, progress, context), context);
    case "same":
      return newSame(game, progress.no, context);
    case "mates":
      return newMates(game, progress, context);
    default:
      return newChoice(game, segment, context);
  }
};

// why: a race needs every phone to start together, so each question waits for a countdown they all share.
const isRace = (segment: RoundKind) => segment === "fast" || (isPuzzleKind(segment) && segment !== "sure");

const leadTime = (game: Game, { segment, no, queue }: Progress) => {
  if (needsFingers(segment) && queue.length > 0) return HANDOVER_MS;
  // why: a host who plays needs their phone back before the next board for everyone.
  if (game.stage?.kind === "round" && no > 0 && hasBoards(segment) && isAfterGuest(game, game.stage.ask))
    return HANDOVER_MS;
  return no === 0 || isRace(segment) ? COUNTDOWN_MS : LEAD_MS;
};

// why: some questions show something first, and only after it does the part to answer open.
const hiddenFor = (ask: Ask) => {
  if (ask.kind === "sure") return SURE_MS;
  return ask.kind === "recall" ? ask.lookMs : 0;
};

// why: whoever plays after the host changed the level would have it easier, or harder, than those before them.
const atLevel = (game: Game, { terms }: Progress): Game =>
  terms === null ? game : { ...game, settings: { ...game.settings, level: terms.level } };

export const askNext = (game: Game, progress: Progress, context: Context): Game | null => {
  const isTogether = isForAll(progress);
  const next = isTogether ? nextBoard(game, progress, context) : progress;
  const drawn = newAsk(atLevel(game, next), next, context);
  if (drawn === null) return null;

  const startsAt = context.now + leadTime(game, progress);
  const opensAt = startsAt + hiddenFor(drawn.ask);
  const ask: Ask = { ...drawn.ask, opensAt, endsAt: opensAt + drawn.seconds * 1000 };
  const queue = isTogether ? guestsInOrder(game, next.segment, context) : next.queue.slice(1);
  return { ...game, used: drawn.used, stage: { ...next, no: next.no + 1, queue, ask } };
};
