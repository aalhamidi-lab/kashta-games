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

// what: the edits a filled form stands for, or null when one of them breaks the rules of its kind.
export const editsFrom = (deck: Deck, draft: Draft, id: string | null): Edit[] | null => {
  const { letter, item, isOnePerLine = false } = DECK_FORMS[deck];
  const drafts = id === null && isOnePerLine ? linesOf(draft) : [draft];
  const edits = drafts.flatMap(each => {
    const edit = v.safeParse(EditSchema, { deck, item: { id: id ?? `${letter}-${newKey()}`, ...item(each) } });
    return edit.success ? [edit.output] : [];
  });
  return edits.length > 0 && edits.length === drafts.length ? edits : null;
};
