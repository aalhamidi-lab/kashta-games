import { useState } from "react";

import type { Deck } from "#content/edits.ts";
import type { Bank } from "#content/schema.ts";
import { holdsText } from "#game/index.ts";
import { DECK_FORMS, type Row } from "#web/owner/decks.ts";

const PAGE = 30;

const holds = ({ title, note }: Row, wanted: string) => holdsText(`${title} ${note}`, wanted);

export const useRows = (bank: Bank) => {
  const [deck, setDeck] = useState<Deck>("questions");
  const [category, setCategory] = useState("");
  const [wanted, setWanted] = useState("");
  const [most, setMost] = useState(PAGE);

  const all = DECK_FORMS[deck].rows(bank);
  const inCategory = category === "" ? all : all.filter(({ draft }) => draft.category === category);
  const found = wanted.trim() === "" ? inCategory : inCategory.filter(row => holds(row, wanted));

  const chooseDeck = (next: Deck) => {
    setDeck(next);
    setCategory("");
    setWanted("");
    setMost(PAGE);
  };
  return {
    deck,
    chooseDeck,
    category,
    chooseCategory: setCategory,
    wanted,
    lookFor: setWanted,
    total: found.length,
    rows: found.slice(0, most),
    showMore: found.length > most ? () => setMost(most + PAGE) : null,
  };
};
