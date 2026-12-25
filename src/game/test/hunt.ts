import { isHunt } from "#game/asks/hunt.ts";
import { SETTLE_MS } from "#game/index.ts";
import { askOn, type Table } from "#game/test/table.ts";

export const huntOn = (table: Table) => {
  const ask = askOn(table);
  if (!isHunt(ask)) throw new Error("nothing to hit on stage");
  return ask;
};

export const balloonsOn = (table: Table) => {
  const ask = huntOn(table);
  if (ask.kind !== "balloons") throw new Error("no balloons on stage");
  return ask;
};

export const targetsOf = (table: Table, isRight: boolean) =>
  [...huntOn(table).targets.entries()].flatMap(([place, target]) => (target.isRight === isRight ? [place] : []));

export const idOf = (table: Table, name: string) => table.game.people.find(person => person.name === name)?.id;

// what: waits until the target has been there for a while, unless it already has, and hits it.
export const hit = (table: Table, device: string, target: number) => {
  const { id, opensAt, targets, lasts } = huntOn(table);
  const at = opensAt + (targets[target]?.after ?? 0) + Math.min(1000, lasts / 2);
  if (at > table.now) table.wait(at - table.now);
  return table.act(device, { type: "hit", ask: id, target, at });
};

export const hitAllRight = (table: Table, ...devices: string[]) => {
  for (const target of targetsOf(table, true)) for (const device of devices) hit(table, device, target);
};

export const huntOver = (table: Table) => {
  const { endsAt } = huntOn(table);
  table.wait(endsAt + SETTLE_MS - table.now);
};

// what: the points of everyone at the table, as a screen that only watches shows them while they play.
export const board = (table: Table) => {
  const { stage } = table.view("host-phone");
  const scores = stage?.kind === "round" && "scores" in stage.ask ? stage.ask.scores : null;
  return table.game.people.map(({ id }) => scores?.[id] ?? 0);
};
