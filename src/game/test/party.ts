import type { Command } from "#game/index.ts";
import type { Bluff, Bomb, Dial, Funny, Outsider, PartyStage, Sketch, Taboo, Tale } from "#game/party-types.ts";
import type { Table } from "#game/test/table.ts";

type Move = [device: string, command: Command];

const HOST = "host-phone";

// what: the phone that plays for somebody: their own while it is here, and a host's when it is not.
export const phoneOf = (table: Table, person: string) => {
  const device = table.game.people.find(({ id }) => id === person)?.device;
  return device !== null && device !== undefined && table.present.has(device) ? device : HOST;
};

export const outsiderOn = (table: Table): Outsider => {
  const { stage } = table.game;
  if (stage?.kind !== "outsider") throw new Error("nobody is out on stage");
  return stage;
};

export const tabooOn = (table: Table): Taboo => {
  const { stage } = table.game;
  if (stage?.kind !== "taboo") throw new Error("nobody describes on stage");
  return stage;
};

const nextOf = (people: string[], done: (id: string) => boolean) => people.find(id => !done(id));

export const outsiderMove = (table: Table, stage: Outsider, random: (count: number) => number): Move => {
  const { id: game, step, order, seen, votes, outsider, pair, options } = stage;
  const push: Move = [HOST, { type: "push", game, step }];
  const reader = nextOf(order, id => seen.includes(id));
  const voter = nextOf(order, id => id in votes);
  const suspect = order.filter(id => id !== voter)[random(order.length - 1)];
  switch (step) {
    case "cards":
      return reader === undefined ? push : [phoneOf(table, reader), { type: "closeCard", game, person: reader }];
    case "asking":
      return pair < stage.pairs.length ? [HOST, { type: "nextPair", game, pair }] : push;
    case "voting":
      return voter === undefined || suspect === undefined
        ? push
        : [phoneOf(table, voter), { type: "vote", game, person: voter, suspect }];
    case "guessing":
      return [phoneOf(table, outsider), { type: "guessTopic", game, option: random(options.length) }];
    case "done":
      return [HOST, { type: "startRound" }];
  }
};

const tabooMove = (table: Table, stage: Taboo, random: (count: number) => number): Move => {
  const { id: game, step, no, speaker, judge, card } = stage;
  const guessers = table.game.people.filter(({ id, isGone }) => !isGone && id !== speaker && id !== judge);
  const person = guessers[random(guessers.length || 1)]?.id ?? speaker;
  const tap = { game, card: card?.id ?? "none", at: table.now };
  if (step === "ready") return [HOST, { type: "describe", game, no }];
  if (step === "over") return [HOST, { type: "startRound" }];
  if (step === "said" || random(8) === 0) return [HOST, { type: "push", game, step: `${step}${no}` }];
  if (random(5) === 0) return [phoneOf(table, judge), { type: "banWord", ...tap }];
  return random(3) === 0
    ? [phoneOf(table, speaker), { type: "passWord", ...tap }]
    : [phoneOf(table, speaker), { type: "gotWord", ...tap, person }];
};

export const bombOn = (table: Table): Bomb => {
  const { stage } = table.game;
  if (stage?.kind !== "bomb") throw new Error("no bomb on stage");
  return stage;
};

export const bluffOn = (table: Table): Bluff => {
  const { stage } = table.game;
  if (stage?.kind !== "bluff") throw new Error("nobody bluffs on stage");
  return stage;
};

const bombMove = (table: Table, stage: Bomb, random: (count: number) => number): Move => {
  const { id: game, step, no, holder, turn } = stage;
  if (step === "over") return [HOST, { type: "startRound" }];
  if (step !== "burning") return [HOST, { type: "push", game, step: `${step}${no}` }];
  if (random(8) === 0) return [HOST, { type: "passBomb", game, turn }];
  return [phoneOf(table, holder), { type: "answerBomb", game, turn, option: random(4), at: table.now }];
};

const bluffMove = (table: Table, stage: Bluff, random: (count: number) => number): Move => {
  const { id: game, step, no, order, lies, votes, answers } = stage;
  const push: Move = [HOST, { type: "push", game, step: `${step}${no}` }];
  const writer = nextOf(order, id => id in lies);
  const voter = nextOf(order, id => id in votes);
  const answer = answers[random(answers.length || 1)]?.id ?? "none";
  if (step === "over") return [HOST, { type: "startRound" }];
  if (random(9) === 0) return [HOST, { type: "dropAnswer", game, answer }];
  if (step === "writing" && writer !== undefined) {
    return [phoneOf(table, writer), { type: "writeLie", game, no, person: writer, text: `كذبة ${random(4)}` }];
  }
  if (step !== "choosing" || voter === undefined) return push;
  return [phoneOf(table, voter), { type: "pickAnswer", game, person: voter, answer }];
};

export const funnyOn = (table: Table): Funny => {
  const { stage } = table.game;
  if (stage?.kind !== "funny") throw new Error("nobody writes an ending on stage");
  return stage;
};

export const taleOn = (table: Table): Tale => {
  const { stage } = table.game;
  if (stage?.kind !== "tale") throw new Error("nobody tells a tale on stage");
  return stage;
};

const funnyMove = (table: Table, stage: Funny, random: (count: number) => number): Move => {
  const { id: game, step, no, order, endings, votes, answers } = stage;
  const push: Move = [HOST, { type: "push", game, step: `${step}${no}` }];
  const writer = nextOf(order, id => id in endings);
  const voter = nextOf(order, id => id in votes);
  const answer = answers[random(answers.length || 1)]?.id ?? "none";
  if (step === "over") return [HOST, { type: "startRound" }];
  if (random(9) === 0) return [HOST, { type: "dropAnswer", game, answer }];
  if (step === "writing" && writer !== undefined) {
    return [phoneOf(table, writer), { type: "writeEnding", game, no, person: writer, text: `نهاية ${random(4)}` }];
  }
  if (step !== "choosing" || voter === undefined || random(9) === 0) return push;
  return [phoneOf(table, voter), { type: "pickAnswer", game, person: voter, answer }];
};

const taleMove = (table: Table, stage: Tale, random: (count: number) => number): Move => {
  const { id: game, step, no, teller, votes } = stage;
  const voters = table.game.people.filter(({ id, isGone }) => !isGone && id !== teller).map(({ id }) => id);
  const voter = nextOf(voters, id => id in votes);
  const isTrue = random(2) === 0;
  const push: Move = [HOST, { type: "push", game, step: `${step}${no}` }];
  switch (step) {
    case "ready":
      if (random(6) === 0) return [HOST, { type: "passSpeaker", game, no }];
      if (random(6) === 0) return [phoneOf(table, teller), { type: "changeTale", game, no }];
      return [phoneOf(table, teller), { type: "chooseTale", game, no, isTrue }];
    case "telling":
      return [phoneOf(table, teller), { type: "endTale", game, no }];
    case "voting":
      return voter === undefined || random(9) === 0
        ? push
        : [phoneOf(table, voter), { type: "judgeTale", game, no, person: voter, isTrue }];
    case "shown":
      return push;
    case "over":
      return [HOST, { type: "startRound" }];
  }
};

export const sketchOn = (table: Table): Sketch => {
  const { stage } = table.game;
  if (stage?.kind !== "sketch") throw new Error("nobody draws on stage");
  return stage;
};

export const dialOn = (table: Table): Dial => {
  const { stage } = table.game;
  if (stage?.kind !== "dial") throw new Error("no dial on stage");
  return stage;
};

const othersThan = (table: Table, person: string) =>
  table.game.people.filter(({ id, isGone }) => !isGone && id !== person).map(({ id }) => id);

const calledOut = ({ id: game, no, left }: Sketch, person: string, isUnsure: boolean): Move => [
  HOST,
  isUnsure ? { type: "nameSketch", game, no, isNaming: left === null } : { type: "knewSketch", game, no, person },
];

const sketchMove = (table: Table, stage: Sketch, random: (count: number) => number): Move => {
  const { id: game, step, no, artist, card, found } = stage;
  const guesser = nextOf(othersThan(table, artist), id => id in found);
  const push: Move = [HOST, { type: "push", game, step: `${step}${no}` }];
  if (step === "over") return [HOST, { type: "startRound" }];
  if (step === "shown") return push;
  if (step === "ready") {
    return random(6) === 0
      ? [HOST, { type: "passSpeaker", game, no }]
      : [phoneOf(table, artist), { type: "takeTurn", game, no }];
  }
  if (random(8) === 0) return [phoneOf(table, artist), { type: "changeCard", game, no }];
  if (guesser === undefined || random(12) === 0) return push;
  if (table.game.isOnePhone) return calledOut(stage, guesser, random(3) === 0);
  const text = random(3) === 0 ? "شي ثاني" : (card?.word ?? "");
  return [phoneOf(table, guesser), { type: "guessSketch", game, no, person: guesser, text, at: table.now }];
};

const dialMove = (table: Table, stage: Dial, random: (count: number) => number): Move => {
  const { id: game, step, no, giver, order, aims } = stage;
  const aimer = nextOf(order, id => id in aims || !table.game.people.some(one => one.id === id && !one.isGone));
  const push: Move = [HOST, { type: "push", game, step: `${step}${no}` }];
  switch (step) {
    case "ready":
      return random(6) === 0
        ? [HOST, { type: "passSpeaker", game, no }]
        : [phoneOf(table, giver), { type: "takeTurn", game, no }];
    case "hinting":
      return random(6) === 0
        ? [phoneOf(table, giver), { type: "changeCard", game, no }]
        : [phoneOf(table, giver), { type: "giveHint", game, no, text: "شاهي العصر" }];
    case "aiming": {
      const aim = { type: "aim", game, no, place: random(101), isFinal: random(4) > 0 } as const;
      return aimer === undefined || random(12) === 0 ? push : [phoneOf(table, aimer), { ...aim, person: aimer }];
    }
    case "shown":
      return push;
    case "over":
      return [HOST, { type: "startRound" }];
  }
};

export const partyMove = (table: Table, stage: PartyStage, random: (count: number) => number): Move => {
  switch (stage.kind) {
    case "outsider":
      return outsiderMove(table, stage, random);
    case "taboo":
      return tabooMove(table, stage, random);
    case "bomb":
      return bombMove(table, stage, random);
    case "bluff":
      return bluffMove(table, stage, random);
    case "funny":
      return funnyMove(table, stage, random);
    case "tale":
      return taleMove(table, stage, random);
    case "sketch":
      return sketchMove(table, stage, random);
    case "dial":
      return dialMove(table, stage, random);
  }
};
