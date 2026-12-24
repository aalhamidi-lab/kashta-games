import { drawFresh } from "#game/chance.ts";
import { atTable, average, award, personAt, phonesHere, withoutEmptySeats, withPerson } from "#game/people.ts";
import { isScored, isTalkDeck, SETTLE_MS } from "#game/rules.ts";
import type { Context, Game, Outcome, Person, Pool, TalkDeck, Topic, Turn } from "#game/types.ts";

interface Draw {
  used: Game["used"];
  topic: Topic;
}

const drawFrom = <T extends { id: string }>(
  { used }: Game,
  { pool, items, topicOf }: { pool: Pool; items: T[]; topicOf: (item: T) => Topic },
  { random }: Context
): Draw | null => {
  const drawn = drawFresh({ items, used: used[pool], random });
  return drawn === null ? null : { used: { ...used, [pool]: drawn.used }, topic: topicOf(drawn.item) };
};

const talkTopics = ({ settings }: Game, { bank }: Context) => {
  const images = bank.images.map(id => ({ id, topic: { kind: "image", image: id } satisfies Topic }));
  const texts = bank.topics.map(({ id, text }) => ({ id, topic: { kind: "text", text } satisfies Topic }));
  if (settings.topics === "texts" && texts.length > 0) return texts;
  return settings.topics === "images" && images.length > 0 ? images : [...images, ...texts];
};

const textTopic = ({ text }: { text: string }): Topic => ({ kind: "text", text });

const drawTopic = (game: Game, deck: TalkDeck, speaker: Person, context: Context): Draw | null => {
  const { bank } = context;
  const friends = atTable(game).filter(({ id }) => id !== speaker.id);
  const draws = {
    talk: () =>
      drawFrom(game, { pool: "talk", items: talkTopics(game, context), topicOf: item => item.topic }, context),
    story: () => drawFrom(game, { pool: "stories", items: bank.stories, topicOf: textTopic }, context),
    wisdom: () => drawFrom(game, { pool: "wisdom", items: bank.wisdom, topicOf: textTopic }, context),
    kind: () =>
      drawFrom(
        game,
        { pool: "friends", items: friends, topicOf: ({ id }) => ({ kind: "friend", person: id }) },
        context
      ),
  };
  return draws[deck]();
};

const nextSpeaker = (people: Person[]) =>
  people.reduce<Person | null>((next, person) => (next === null || person.turns < next.turns ? person : next), null);

const isBusy = ({ stage }: Game) => stage?.kind === "turn" && (stage.phase === "talking" || stage.phase === "rating");

export const drawTurn = (game: Game, after: string | null, context: Context): Outcome => {
  if (!isTalkDeck(game.segment)) return "noSegment";
  if ((game.stage?.id ?? null) !== after || isBusy(game)) return "movedOn";

  const table = withoutEmptySeats(game);
  const people = atTable(table);
  const speaker = nextSpeaker(people);
  if (speaker === null) return "noPlayers";
  if (game.segment === "kind" && people.length < 2) return "needsTwoPlayers";

  const drawn = drawTopic(table, game.segment, speaker, context);
  if (drawn === null) return "nothingLeft";

  const turn: Turn = {
    kind: "turn",
    id: context.newId(),
    deck: game.segment,
    speaker: speaker.id,
    topic: drawn.topic,
    phase: "ready",
    endsAt: null,
    ratings: {},
    average: null,
  };
  return { ...withPerson(table, speaker.id, { turns: speaker.turns + 1 }), used: drawn.used, stage: turn };
};

const onStage = ({ stage }: Game, id: string, phase: Turn["phase"]) =>
  stage?.kind === "turn" && stage.id === id && stage.phase === phase ? stage : null;

export const changeTopic = (game: Game, id: string, context: Context): Outcome => {
  const turn = onStage(game, id, "ready");
  const speaker = turn && personAt(game, turn.speaker);
  if (!turn || !speaker) return "movedOn";

  const drawn = drawTopic(game, turn.deck, speaker, context);
  return drawn === null ? "nothingLeft" : { ...game, used: drawn.used, stage: { ...turn, topic: drawn.topic } };
};

export const startTalking = (game: Game, id: string, { now }: Context): Outcome => {
  const turn = onStage(game, id, "ready");
  if (turn === null) return "movedOn";
  return { ...game, stage: { ...turn, phase: "talking", endsAt: now + game.settings.talkSeconds * 1000 } };
};

export const ratersOf = (game: Game, turn: Turn, context: Context) =>
  phonesHere(game, context).filter(({ id }) => id !== turn.speaker);

const closeTalk = (game: Game, turn: Turn, context: Context): Game => {
  if (!isScored(turn.deck)) return { ...game, stage: { ...turn, phase: "done", endsAt: null } };

  // why: with no phones to rate from, the table agrees out loud and the host enters it, so no clock runs.
  const hasRaters = ratersOf(game, turn, context).length > 0;
  const endsAt = hasRaters ? context.now + game.settings.rateSeconds * 1000 : null;
  return { ...game, stage: { ...turn, phase: "rating", endsAt } };
};

export const finishTalking = (game: Game, id: string, context: Context): Outcome => {
  const turn = onStage(game, id, "talking");
  return turn === null ? "movedOn" : closeTalk(game, turn, context);
};

export const rate = (game: Game, id: string, { rater, value }: { rater: string; value: number }): Outcome => {
  const turn = onStage(game, id, "rating");
  if (turn === null) return "late";
  if (turn.speaker === rater) return "notYourTurn";
  return { ...game, stage: { ...turn, ratings: { ...turn.ratings, [rater]: value } } };
};

const closeRating = (game: Game, turn: Turn, agreed: number | null): Game => {
  const values = Object.values(turn.ratings);
  const score = values.length > 0 ? average(values) : agreed;
  const done: Turn = { ...turn, phase: "done", endsAt: null, average: score };
  const scored = score === null ? game : award(game, [{ person: turn.speaker, points: score }]);
  return { ...scored, stage: done };
};

export const judge = (game: Game, id: string, agreed: number | null): Outcome => {
  const turn = onStage(game, id, "rating");
  return turn === null ? "movedOn" : closeRating(game, turn, agreed);
};

export const stepTurn = (game: Game, turn: Turn, context: Context): Game => {
  const { now } = context;
  if (turn.phase === "talking") return now >= (turn.endsAt ?? now) ? closeTalk(game, turn, context) : game;
  if (turn.phase !== "rating") return game;

  const raters = ratersOf(game, turn, context);
  const isEveryoneIn = raters.length > 0 && raters.every(({ id }) => id in turn.ratings);
  const isTimeUp = turn.endsAt !== null && now >= turn.endsAt + SETTLE_MS;
  return isEveryoneIn || isTimeUp ? closeRating(game, turn, null) : game;
};

export const turnWake = ({ phase, endsAt }: Turn) => {
  if (endsAt === null) return null;
  return phase === "rating" ? endsAt + SETTLE_MS : endsAt;
};
