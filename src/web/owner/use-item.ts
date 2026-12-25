import { useState, type SyntheticEvent } from "react";

import type { Deck } from "#content/edits.ts";
import type { Bank } from "#content/schema.ts";
import type { Draft, Row } from "#web/owner/decks.ts";
import { editsFrom } from "#web/owner/edits-from.ts";
import { faultIn, quote } from "#web/owner/fault-in.ts";
import { removeItem, saveItems } from "#web/owner/owner-api.ts";
import { twinIn } from "#web/owner/twin-in.ts";
import type { Change } from "#web/owner/use-owner.ts";
import { say } from "#web/ui/notices.ts";

interface Opened {
  bank: Bank;
  deck: Deck;
  row: Row | null;
  change: Change;
  onClose: () => void;
}

export const useItem = ({ bank, deck, row, change, onClose }: Opened) => {
  const [draft, setDraft] = useState<Draft>(row?.draft ?? {});
  const [isSending, setIsSending] = useState(false);
  const id = row?.id ?? null;

  const run = async (work: Parameters<Change>[0], done: string) => {
    setIsSending(true);
    const isDone = await change(work, done);
    setIsSending(false);
    if (isDone) onClose();
  };
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    const edits = editsFrom(deck, draft, id);
    const twin = twinIn(deck, bank, edits ?? []);
    if (edits === null) say(faultIn(deck, draft));
    else if (twin === null) void run(() => saveItems(edits), id === null ? "انضاف" : "انحفظ");
    else say(`${quote(twin)} موجود من قبل، عدّله بدل ما تكرّره`);
  };
  const remove = () => {
    if (id !== null) void run(() => removeItem(deck, id), "انحذف");
  };
  const fill = (name: string, value: string) => setDraft({ ...draft, [name]: value });
  return { draft, fill, submit, remove, isSending };
};
