import type { Command } from "#game/index.ts";
import type { Outsider, Taboo } from "#game/party-types.ts";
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

export const tabooMove = (table: Table, stage: Taboo, random: (count: number) => number): Move => {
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
