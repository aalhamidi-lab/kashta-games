import { useState, type SyntheticEvent } from "react";

import type { Deck } from "#content/edits.ts";
import type { Draft, Row } from "#web/owner/decks.ts";
import { editsFrom } from "#web/owner/edits-from.ts";
import { faultIn } from "#web/owner/fault-in.ts";
import { removeItem, saveItems } from "#web/owner/owner-api.ts";
import type { Change } from "#web/owner/use-owner.ts";
import { say } from "#web/ui/notices.ts";

interface Opened {
  deck: Deck;
  row: Row | null;
  change: Change;
  onClose: () => void;
}

export const useItem = ({ deck, row, change, onClose }: Opened) => {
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
    if (edits === null) say(faultIn(deck, draft));
    else void run(() => saveItems(edits), id === null ? "انضاف" : "انحفظ");
  };
  const remove = () => {
    if (id !== null) void run(() => removeItem(deck, id), "انحذف");
  };
  const fill = (name: string, value: string) => setDraft({ ...draft, [name]: value });
  return { draft, fill, submit, remove, isSending };
};
