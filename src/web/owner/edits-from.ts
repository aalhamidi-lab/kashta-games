import * as v from "valibot";

import { EditSchema, type Deck, type Edit } from "#content/edits.ts";
import { newKey } from "#web/new-key.ts";
import { DECK_FORMS, type Draft } from "#web/owner/decks.ts";

const linesOf = ({ text = "" }: Draft): Draft[] =>
  text
    .split("\n")
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => ({ text: line }));

export type FormIssue = v.InferIssue<typeof EditSchema>;

// what: a filled form, one item at a time, with what breaks the rules of its kind.
export const readForm = (deck: Deck, draft: Draft, id: string | null) => {
  const { letter, item, isOnePerLine = false } = DECK_FORMS[deck];
  const drafts = id === null && isOnePerLine ? linesOf(draft) : [draft];
  return drafts.map(each =>
    v.safeParse(EditSchema, { deck, item: { id: id ?? `${letter}-${newKey()}`, ...item(each) } })
  );
};

// what: the edits a filled form stands for, or null when one of them cannot be saved.
export const editsFrom = (deck: Deck, draft: Draft, id: string | null): Edit[] | null => {
  const read = readForm(deck, draft, id);
  const edits = read.flatMap(({ success, output }) => (success ? [output] : []));
  return edits.length > 0 && edits.length === read.length ? edits : null;
};
