// what: the last question bank the server sent, kept so solo play has the owner's newest questions offline.
import { observable } from "@legendapp/state";

import { persist } from "@/lib/storage";
import { bundledContent, readContent, type Bank } from "@/modules/content";

interface LibraryState {
  rawContent: Record<string, unknown> | null;
}

const initialState = (): LibraryState => ({ rawContent: null });

export const library$ = observable<LibraryState>(initialState());

persist(library$, "library");

export const libraryBank = (): Bank => {
  const { rawContent } = library$.peek();
  return rawContent === null ? bundledContent().bank : readContent(rawContent).bank;
};
