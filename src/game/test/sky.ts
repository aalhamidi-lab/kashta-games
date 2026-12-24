import { SETTLE_MS } from "#game/index.ts";
import { askOn, type Table } from "#game/test/table.ts";

export const balloonsOn = (table: Table) => {
  const ask = askOn(table);
  if (ask.kind !== "balloons") throw new Error("no balloons on stage");
  return ask;
};

export const placesOf = (table: Table, isRight: boolean) =>
  balloonsOn(table).balloons.flatMap((balloon, place) => (balloon.isRight === isRight ? [place] : []));

export const idOf = (table: Table, name: string) => table.game.people.find(person => person.name === name)?.id;

// what: waits until the balloon is well in the air, unless it already is, and pops it.
export const pop = (table: Table, device: string, balloon: number) => {
  const { id, opensAt, balloons } = balloonsOn(table);
  const at = opensAt + (balloons[balloon]?.after ?? 0) + 1000;
  if (at > table.now) table.wait(at - table.now);
  return table.act(device, { type: "pop", ask: id, balloon, at });
};

export const popAllRight = (table: Table, ...devices: string[]) => {
  for (const balloon of placesOf(table, true)) for (const device of devices) pop(table, device, balloon);
};

export const skyOver = (table: Table) => {
  const { endsAt } = balloonsOn(table);
  table.wait(endsAt + SETTLE_MS - table.now);
};

// what: the points of everyone at the table, as a screen that only watches shows them while the balloons fly.
export const board = (table: Table) => {
  const { stage } = table.view("host-phone");
  const scores = stage?.kind === "round" && stage.ask.kind === "balloons" ? stage.ask.scores : null;
  return table.game.people.map(({ id }) => scores?.[id] ?? 0);
};
