import type { Content } from "@/modules/content";
import { pickFresh } from "@/modules/game/chance";
import type { Blocked, Game, Inputs, Rating, TalkDeck, TalkTurn, Topic } from "@/modules/game/game.types";
import { addPoints, average } from "@/modules/game/scores";
import { isTalkDeck } from "@/modules/game/segments";

interface Draw {
  game: Game;
  topic: Topic;
}

const textTopic = (text: string): Topic => ({ kind: "txt", ref: text, text });

const itself = (text: string) => text;

const drawText = (game: Game, texts: string[], history: "usedS" | "usedW", { random }: Inputs): Draw | null => {
  const drawn = pickFresh({ items: texts, keyOf: itself, used: game[history], random });
  return drawn && { game: { ...game, [history]: drawn.used }, topic: textTopic(drawn.item) };
};

const drawFriend = (game: Game, speaker: string, { random }: Inputs): Draw | null => {
  const others = game.roster.filter(name => name !== speaker);
  const drawn = pickFresh({ items: others, keyOf: itself, used: game.usedK, random });
  return (
    drawn && {
      game: { ...game, usedK: drawn.used },
      topic: { kind: "txt", ref: drawn.item, text: `قل كلمة طيبة في «${drawn.item}»` },
    }
  );
};

const talkTopics = ({ bank, settings }: Content): Topic[] => {
  const images = bank.images.map((ref): Topic => ({ kind: "img", ref, text: "" }));
  const topics = bank.topics.map(textTopic);
  if (settings.src === "txt") return topics;
  return settings.src === "img" && images.length > 0 ? images : [...images, ...topics];
};

const drawTopicOrImage = (game: Game, content: Content, { random }: Inputs): Draw | null => {
  const keyOf = ({ kind, ref }: Topic) => `${kind}:${ref}`;
  const used = [...game.usedI.map(ref => `img:${ref}`), ...game.usedT.map(ref => `txt:${ref}`)];
  const drawn = pickFresh({ items: talkTopics(content), keyOf, used, random });
  if (drawn === null) return null;

  const refsOf = (kind: Topic["kind"]) =>
    drawn.used.filter(key => key.startsWith(`${kind}:`)).map(key => key.slice(kind.length + 1));
  return { game: { ...game, usedI: refsOf("img"), usedT: refsOf("txt") }, topic: drawn.item };
};

const drawFor = ({ deck, name }: { deck: TalkDeck; name: string }, game: Game, content: Content, inputs: Inputs) =>
  ({
    talk: () => drawTopicOrImage(game, content, inputs),
    story: () => drawText(game, content.bank.stories, "usedS", inputs),
    wisdom: () => drawText(game, content.bank.wisdom, "usedW", inputs),
    kind: () => drawFriend(game, name, inputs),
  })[deck]();

const withTurn = (game: Game, change: (turn: TalkTurn) => Partial<TalkTurn>): Game =>
  game.talk === null || game.talk.phase === "none" ? game : { ...game, talk: { ...game.talk, ...change(game.talk) } };

export const drawTurn = (game: Game, content: Content, inputs: Inputs): Game | Blocked => {
  const deck = isTalkDeck(game.mode) ? game.mode : "talk";
  const no = game.talk === null ? 0 : game.talk.no + 1;
  const name = game.roster[no % game.roster.length];
  if (name === undefined) return "noPlayers";
  if (deck === "kind" && game.roster.length < 2) return "needsTwoPlayers";

  const drawn = drawFor({ deck, name }, game, content, inputs);
  if (drawn === null) return "noContent";

  const { dur, rtime } = content.settings;
  const turn: TalkTurn = { ...drawn.topic, tid: inputs.newId(), no, deck, name, phase: "ready", dur, rtime };
  return { ...drawn.game, talk: turn };
};

export const changeTopic = (game: Game, content: Content, inputs: Inputs): Game => {
  const { talk } = game;
  if (talk?.phase !== "ready") return game;

  const drawn = drawFor(talk, game, content, inputs);
  return drawn === null ? game : withTurn(drawn.game, () => drawn.topic);
};

export const startTalk = (game: Game, now: number): Game =>
  game.talk?.phase === "ready" ? withTurn(game, turn => ({ phase: "talk", end: now + turn.dur * 1000 })) : game;

export const closeTalk = (game: Game, now: number): Game => {
  if (game.talk?.phase !== "talk") return game;
  return withTurn(game, turn =>
    turn.deck === "kind" ? { phase: "done", n: 0 } : { phase: "rate", rateEnd: now + turn.rtime * 1000 }
  );
};

export const closeRating = (game: Game, ratings: Rating[]): Game => {
  const { talk } = game;
  if (talk?.phase !== "rate") return game;

  const values = ratings.filter(rating => rating.name !== talk.name).map(rating => rating.v);
  if (values.length === 0) return withTurn(game, () => ({ phase: "done", n: 0, avg: 0 }));

  const avg = average(values);
  return withTurn(addPoints(game, talk.name, avg), () => ({ phase: "done", n: values.length, avg }));
};
