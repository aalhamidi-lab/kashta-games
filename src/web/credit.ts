import { CreditSchema } from "#protocol/messages.ts";
import { readSaved, save } from "#web/saved.ts";
import { Store } from "#web/table/store.ts";

const SAVED_AS = "credit";

// why: a page that never greets the server, or has no connection, still ends with the line that was there last.
export const credit = new Store(readSaved(SAVED_AS, CreditSchema) ?? "");

export const hearCredit = (line: string) => {
  if (line === credit.get()) return;
  credit.set(line);
  save(SAVED_AS, line);
};
