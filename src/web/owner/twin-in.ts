import { withEdits, type Deck, type Edit } from "#content/edits.ts";
import type { Bank } from "#content/schema.ts";
import { isSameText } from "#game/index.ts";
import { DECK_FORMS, type Row } from "#web/owner/decks.ts";

// what: the text of the first edit that says what another item of its deck says already.
export const twinIn = (deck: Deck, bank: Bank, edits: readonly Edit[]) => {
  const { rows } = DECK_FORMS[deck];
  const saved = edits.map(({ item }) => ({ id: item.id, deck, item: JSON.stringify(item) }));
  const all = rows(withEdits(bank, saved));
  const texts = new Map(rows(bank).map(({ id, title }) => [id, title]));
  // why: whoever corrects an old item only in its answer has not repeated anything.
  const isNewText = ({ id, title }: Row) => edits.some(({ item }) => item.id === id) && texts.get(id) !== title;
  const hasTwin = ({ id, title }: Row) => all.some(other => other.id !== id && isSameText(other.title, title));
  return all.find(row => isNewText(row) && hasTwin(row))?.title ?? null;
};
