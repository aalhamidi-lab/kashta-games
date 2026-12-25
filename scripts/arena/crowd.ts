import { COUNTRIES } from "#content/countries.ts";
import type { Bank } from "#content/schema.ts";
import {
  canPlayFor,
  keyFor,
  LETTERS,
  SURE_POINTS,
  type AskView,
  type BalloonsView,
  type ChoiceView,
  type ClueView,
  type ClosingView,
  type Command,
  type DishView,
  type GameView,
  type GlobeView,
  type HuntView,
  type LandView,
  type MazeView,
  type RecallView,
  type LineView,
  type StageView,
  type SureView,
  type TurnView,
  type WhackView,
  type WordView,
} from "#game/index.ts";
import { PING } from "#protocol/messages.ts";
import type { Review } from "#protocol/review.ts";
import { startOf } from "#web/stage/start-of.ts";

import { Phone } from "../../tests/live/pretend-phone.ts";

const LOOK_EVERY_MS = 300;
// why: the room takes a phone that stopped its pings for one that left, and shows its player in gray.
const PING_EVERY_MS = 12_000;
const SKILLS = [0.9, 0.55, 0.75, 0.35, 0.65];

const between = (least: number, most: number) => least + Math.random() * (most - least);
const oneOf = (count: number) => Math.floor(Math.random() * count);

interface Player {
  bank: Bank;
  skill: number;
}

interface Move {
  after: number;
  command: (now: number) => Command;
}

const rightWords = ({ topic, targets }: BalloonsView, bank: Bank) => {
  const right = new Set(bank.balloons.find(one => one.topic === topic)?.right);
  return targets.map(({ word }) => right.has(word));
};

const wantedOnes = ({ signs, targets }: WhackView) =>
  targets.map(({ head, after }) => signs.findLast(({ from }) => from <= after)?.head === head);

const hitMoves = (ask: HuntView, { bank, skill }: Player): Move[] => {
  const isBalloons = ask.kind === "balloons";
  const isRight = isBalloons ? rightWords(ask, bank) : wantedOnes(ask);
  const [quickest, slowest] = isBalloons ? [1000, 3500] : [350, ask.lasts * 0.9];
  return ask.targets.flatMap(({ after }, target) => {
    const chance = isRight[target] === true ? skill : (1 - skill) / 3;
    const reaction = ask.opensAt - Date.now() + after + between(quickest, slowest);
    if (Math.random() > chance) return [];
    return [{ after: reaction, command: (at): Command => ({ type: "hit", ask: ask.id, target, at }) }];
  });
};

const guessMoves = ({ id, hint, cells }: WordView, { bank, skill }: Player): Move[] => {
  const word = bank.words.find(one => one.hint === hint && Array.from(one.word).length === cells.length)?.word;
  const text = Math.random() < skill ? (word ?? "") : "ما أدري";
  return [{ after: between(9000, 26_000), command: at => ({ type: "guess", ask: id, text, at }) }];
};

const letterMoves = ({ id, hint, cells, tries }: DishView, { bank, skill }: Player): Move[] => {
  const word = bank.words.find(one => one.hint === hint && Array.from(one.word).length === cells.length)?.word ?? "";
  const keys = new Set(Array.from(word, keyFor));
  const left = LETTERS.filter(letter => !tries.some(one => one.letter === letter));
  const good = left.filter(letter => keys.has(letter));
  const from = Math.random() < skill && good.length > 0 ? good : left;
  const letter = from[oneOf(from.length)] ?? "ا";
  return [{ after: between(2200, 6500), command: at => ({ type: "letter", ask: id, letter, at }) }];
};

const lineMoves = ({ id, tiles }: LineView, { bank, skill }: Player): Move[] => {
  const isSame = (halves: string[]) => halves.join(" ").split(" ").toSorted().join() === [...tiles].toSorted().join();
  const words = Math.random() < skill ? bank.lines.find(({ halves }) => isSame(halves))?.halves.join(" ") : undefined;
  const left = tiles.map((tile, place) => ({ tile, place }));
  const order = (words?.split(" ") ?? tiles).map(word => {
    const [found] = left.splice(
      left.findIndex(({ tile }) => tile === word),
      1
    );
    return found?.place ?? 0;
  });
  return [{ after: between(9000, 24_000), command: at => ({ type: "arrange", ask: id, order, at }) }];
};

const landMoves = ({ id, tiles }: LandView, { bank, skill }: Player): Move[] => {
  const sorted = (letters: string[]) => letters.toSorted().join("");
  const known = bank.towns.find(({ place }) => sorted(Array.from(place.replaceAll(" ", ""))) === sorted(tiles));
  const letters = Math.random() < skill && known !== undefined ? Array.from(known.place.replaceAll(" ", "")) : tiles;
  const left = tiles.map((tile, place) => ({ tile, place }));
  const order = letters.map(
    letter =>
      left.splice(
        Math.max(
          0,
          left.findIndex(({ tile }) => tile === letter)
        ),
        1
      )[0]?.place ?? 0
  );
  return [{ after: between(6000, 18_000), command: at => ({ type: "arrange", ask: id, order, at }) }];
};

const clueMoves = ({ id, clues, options }: ClueView, { bank, skill }: Player): Move[] => {
  const name = bank.prophets.find(prophet => prophet.clues[0] === clues[0])?.name;
  const right = options.findIndex(option => option === name);
  const option = right !== -1 && Math.random() < skill ? right : oneOf(options.length);
  return [{ after: between(3000, 20_000), command: at => ({ type: "answer", ask: id, option, at }) }];
};

// why: a pretend player cannot remember, so it picks about as many as it saw, by chance.
const recallMoves = ({ id, step, options, count }: RecallView): Move[] => {
  if (step !== "picking") return [];
  const picked = options.map((_, place) => place).filter(() => Math.random() < count / options.length);
  return [{ after: between(4000, 15_000), command: at => ({ type: "recall", ask: id, options: picked, at }) }];
};

// why: a pretend player walks to the word it believes in, which takes it a while in the maze.
const mazeMoves = ({ id, text, options }: MazeView, { bank, skill }: Player): Move[] => {
  const end = bank.sayings.find(saying => saying.start === text)?.end;
  const right = options.findIndex(option => option === end);
  const option = right !== -1 && Math.random() < skill ? right : oneOf(options.length);
  return [{ after: between(8000, 30_000), command: at => ({ type: "answer", ask: id, option, at }) }];
};

const placeMoves = ({ id, text }: GlobeView, { bank, skill }: Player): Move[] => {
  const right = bank.places.find(place => place.text === text)?.country ?? "SA";
  const near = COUNTRIES.get(right)?.near ?? [];
  const anywhere = [...COUNTRIES.keys()];
  // why: whoever misses usually knows the part of the world, and only now and then none of it.
  const missed = (Math.random() < 0.7 ? near[oneOf(near.length)] : anywhere[oneOf(anywhere.length)]) ?? right;
  const country = Math.random() < skill ? right : missed;
  return [{ after: between(4000, 14_000), command: at => ({ type: "locate", ask: id, country, at }) }];
};

const choiceMoves = ({ id, text, options }: ChoiceView | SureView, { bank, skill }: Player): Move[] => {
  const answer = bank.questions.find(question => question.text === text)?.answer;
  const right = options.findIndex(option => option === answer);
  const option = right !== -1 && Math.random() < skill ? right : oneOf(options.length);
  return [{ after: between(1500, 8000), command: at => ({ type: "answer", ask: id, option, at }) }];
};

const sureMoves = (ask: SureView, player: Player, me: string | null): Move[] => {
  if (ask.step === "out") return choiceMoves(ask, player);
  if (ask.step === "chosen") return [];
  const affordable = SURE_POINTS.filter(points => canPlayFor(ask.purses[ask.player ?? me ?? ""] ?? 0, points));
  const points = affordable[oneOf(affordable.length)] ?? SURE_POINTS[0];
  return [{ after: between(1200, 6000), command: at => ({ type: "sure", ask: ask.id, points, at }) }];
};

const movesFor = (ask: AskView, player: Player, me: string | null): Move[] => {
  if ("canPlay" in ask && !ask.canPlay) return [];
  switch (ask.kind) {
    case "choice":
      return choiceMoves(ask, player);
    case "sure":
      return sureMoves(ask, player, me);
    case "mates": {
      const option = oneOf(ask.options.length);
      if (ask.isUntold && ask.about === me)
        return [{ after: 3000, command: () => ({ type: "tell", ask: ask.id, option }) }];
      return ask.isUntold
        ? []
        : [{ after: between(2000, 9000), command: at => ({ type: "answer", ask: ask.id, option, at }) }];
    }
    case "same":
      return [
        { after: between(1500, 7000), command: at => ({ type: "same", ask: ask.id, isMe: Math.random() < 0.5, at }) },
      ];
    case "word":
      return guessMoves(ask, player);
    case "dish":
      return ask.canCook ? letterMoves(ask, player) : [];
    case "line":
      return lineMoves(ask, player);
    case "land":
      return landMoves(ask, player);
    case "clue":
      return clueMoves(ask, player);
    case "recall":
      return recallMoves(ask);
    case "maze":
      return mazeMoves(ask, player);
    case "globe":
      return placeMoves(ask, player);
    case "balloons":
    case "whack":
      return hitMoves(ask, player);
  }
};

const turnMoves = ({ id, phase, speaker, raters, myRating }: TurnView, me: string | null): Move[] => {
  const isMyTurn = speaker === me;
  if (isMyTurn && phase === "ready")
    return [{ after: between(3000, 6000), command: () => ({ type: "begin", turn: id }) }];
  if (isMyTurn && phase === "talking") {
    return [{ after: between(12_000, 20_000), command: () => ({ type: "finish", turn: id }) }];
  }
  const isAsked = phase === "rating" && me !== null && raters.includes(me);
  if (!isAsked || myRating !== null) return [];
  const value = 5 + oneOf(6);
  return [{ after: between(1000, 3500), command: () => ({ type: "rate", turn: id, value }) }];
};

const reviewMoves = ({ id, played, mine }: ClosingView): Move[] => {
  if (mine !== null) return [];
  const best = played[oneOf(played.length)] ?? null;
  const score = 6 + oneOf(5);
  return [{ after: between(2000, 6000), command: () => ({ type: "review", evening: id, score, best }) }];
};

const keyOf = (stage: StageView) => {
  if (stage.kind === "round" && stage.ask.kind === "dish") return `${stage.ask.id}-${stage.ask.turnAt}`;
  if (stage.kind === "round") return "step" in stage.ask ? `${stage.ask.id}-${stage.ask.step}` : stage.ask.id;
  return stage.kind === "turn" ? `${stage.id}-${stage.phase}` : stage.id;
};

const movesOn = (stage: StageView, { me }: GameView, player: Player) => {
  if (stage.kind === "closing") return reviewMoves(stage);
  if (stage.kind === "turn") return turnMoves(stage, me);
  return stage.ask.isRevealed ? [] : movesFor(stage.ask, player, me);
};

// why: a real phone tells the owner as well, so the owner's page has something to show in the arena.
const tellOwner = async (phone: Phone, played: ClosingView["played"], command: Command) => {
  if (command.type !== "review") return;
  const { evening, score, best } = command;
  const id = Math.random().toString(36).slice(2);
  const review: Review = { id, evening, score, best, played, isHost: false, trouble: null, remark: "" };
  await phone.call("POST", "reviews", review);
};

const act = async (phone: Phone, stage: StageView, command: Command) => {
  await phone.send(command);
  if (stage.kind === "closing") await tellOwner(phone, stage.played, command);
};

// what: looks at its phone now and then, and does once what a person would do there.
const play = (phone: Phone, player: Player) => {
  const handled = new Set<string>();
  const look = () => {
    const { view } = phone;
    const stage = view?.stage ?? null;
    if (view === null || stage === null || handled.has(keyOf(stage))) return;
    if (stage.kind === "round" && Date.now() < startOf(stage.ask)) return;
    handled.add(keyOf(stage));
    for (const { after, command } of movesOn(stage, view, player)) {
      setTimeout(() => void act(phone, stage, command(Date.now())).catch(() => null), after);
    }
  };
  setInterval(look, LOOK_EVERY_MS);
  setInterval(() => phone.raw(PING), PING_EVERY_MS);
};

// what: people who join by the code and play like people do: after a while, and not always right.
export const bringCrowd = async (address: string, code: string, names: string[]) => {
  const bank = await new Phone(address).bank();
  return Promise.all(
    names.map(async (name, place) => {
      const phone = await (await new Phone(address).visit()).connect(code);
      const refusal = await phone.send({ type: "join", name, isReturning: false });
      if (refusal !== null) throw new Error(`${name} could not join: ${refusal}`);
      play(phone, { bank, skill: SKILLS[place % SKILLS.length] ?? 0.5 });
      return phone;
    })
  );
};
