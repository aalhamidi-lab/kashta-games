import { keyFor, LETTERS } from "#game/index.ts";
import { askOn, type Table } from "#game/test/table.ts";

export const dishOn = (table: Table) => {
  const ask = askOn(table);
  if (ask.kind !== "dish") throw new Error("nothing is cooking");
  return ask;
};

const keysIn = (word: string) => new Set(Array.from(word).flatMap(letter => keyFor(letter) ?? []));

// what: the letters nobody has tried yet, those of the word or the others.
export const lettersLeft = (table: Table, isRight: boolean) => {
  const { word, given, tries } = dishOn(table);
  const keys = keysIn(word);
  return LETTERS.filter(
    letter => keys.has(letter) === isRight && !given.includes(letter) && !tries.some(one => one.letter === letter)
  );
};

export const cookOn = (table: Table) => {
  const { cook } = dishOn(table);
  return table.game.people.find(({ id }) => id === cook)?.name ?? "";
};

const waitForTurn = (table: Table) => {
  const { opensAt, turnAt } = dishOn(table);
  const start = Math.max(opensAt, turnAt);
  if (table.now < start) table.wait(start - table.now);
};

// what: whoever has the turn picks a letter of the word, or one that is not in it.
export const cookPicks = (table: Table, isRight: boolean, device = cookOn(table)) => {
  waitForTurn(table);
  const [letter = ""] = lettersLeft(table, isRight);
  return table.act(device, { type: "letter", ask: dishOn(table).id, letter, at: table.now });
};
