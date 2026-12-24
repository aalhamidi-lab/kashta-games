import { COUNTRIES } from "#content/countries.ts";
import type { Bank } from "#content/schema.ts";
import type {
  AskView,
  BalloonsView,
  ClosingView,
  Command,
  GameView,
  GlobeView,
  LineView,
  StageView,
  TurnView,
  WordView,
} from "#game/index.ts";
import type { Review } from "#protocol/review.ts";

import { Phone } from "../../tests/live/pretend-phone.ts";

const LOOK_EVERY_MS = 300;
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

const popMoves = ({ id, topic, balloons, opensAt }: BalloonsView, { bank, skill }: Player): Move[] => {
  const right = new Set(bank.balloons.find(one => one.topic === topic)?.right);
  return balloons.flatMap(({ word, after }, balloon) => {
    const chance = right.has(word) ? skill : (1 - skill) / 3;
    const reaction = opensAt - Date.now() + after + between(1000, 3500);
    if (Math.random() > chance) return [];
    return [{ after: reaction, command: (at): Command => ({ type: "pop", ask: id, balloon, at }) }];
  });
};

const guessMoves = ({ id, hint, cells }: WordView, { bank, skill }: Player): Move[] => {
  const word = bank.words.find(one => one.hint === hint && Array.from(one.word).length === cells.length)?.word;
  const text = Math.random() < skill ? (word ?? "") : "ما أدري";
  return [{ after: between(9000, 26_000), command: at => ({ type: "guess", ask: id, text, at }) }];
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

const placeMoves = ({ id, text }: GlobeView, { bank, skill }: Player): Move[] => {
  const right = bank.places.find(place => place.text === text)?.country ?? "SA";
  const near = COUNTRIES.get(right)?.near ?? [];
  const anywhere = [...COUNTRIES.keys()];
  // why: whoever misses usually knows the part of the world, and only now and then none of it.
  const missed = (Math.random() < 0.7 ? near[oneOf(near.length)] : anywhere[oneOf(anywhere.length)]) ?? right;
  const country = Math.random() < skill ? right : missed;
  return [{ after: between(4000, 14_000), command: at => ({ type: "locate", ask: id, country, at }) }];
};

const movesFor = (ask: AskView, player: Player): Move[] => {
  if (ask.kind === "globe") return ask.canPlay ? placeMoves(ask, player) : [];
  if (ask.kind === "balloons") return popMoves(ask, player);
  if (ask.kind === "word") return guessMoves(ask, player);
  if (ask.kind === "line") return lineMoves(ask, player);
  const answer = player.bank.questions.find(({ text }) => text === ask.text)?.answer;
  const right = ask.options.findIndex(option => option === answer);
  const option = right !== -1 && Math.random() < player.skill ? right : oneOf(ask.options.length);
  return [{ after: between(1500, 8000), command: at => ({ type: "answer", ask: ask.id, option, at }) }];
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
  if (stage.kind === "round") return stage.ask.id;
  return stage.kind === "turn" ? `${stage.id}-${stage.phase}` : stage.id;
};

const movesOn = (stage: StageView, { me }: GameView, player: Player) => {
  if (stage.kind === "closing") return reviewMoves(stage);
  if (stage.kind === "turn") return turnMoves(stage, me);
  return stage.ask.isRevealed ? [] : movesFor(stage.ask, player);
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
    if (stage.kind === "round" && Date.now() < stage.ask.opensAt) return;
    handled.add(keyOf(stage));
    for (const { after, command } of movesOn(stage, view, player)) {
      setTimeout(() => void act(phone, stage, command(Date.now())).catch(() => null), after);
    }
  };
  setInterval(look, LOOK_EVERY_MS);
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
