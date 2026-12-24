import type { Bank } from "#content/schema.ts";
import type { AskView, BalloonsView, Command, LineView, TurnView, WordView } from "#game/index.ts";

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

const movesFor = (ask: AskView, player: Player): Move[] => {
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

// what: looks at its phone now and then, and does once what a person would do there.
const play = (phone: Phone, player: Player) => {
  const handled = new Set<string>();
  const look = () => {
    const { stage = null, me = null } = phone.view ?? {};
    if (stage === null) return;
    const isAsk = stage.kind === "round";
    const key = isAsk ? stage.ask.id : `${stage.id}-${stage.phase}`;
    if (handled.has(key) || (isAsk && (stage.ask.isRevealed || Date.now() < stage.ask.opensAt))) return;
    handled.add(key);
    for (const { after, command } of isAsk ? movesFor(stage.ask, player) : turnMoves(stage, me)) {
      setTimeout(() => void phone.send(command(Date.now())).catch(() => null), after);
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
