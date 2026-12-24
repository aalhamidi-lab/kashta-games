import { useSyncExternalStore } from "react";

import { Store } from "#web/table/store.ts";

const SHOWN_MS = 3800;

interface Notice {
  id: number;
  text: string;
}

const notices = new Store<Notice | null>(null);
const last = { id: 0 };

export const say = (text: string) => {
  last.id += 1;
  const { id } = last;
  notices.set({ id, text });
  window.setTimeout(() => {
    if (notices.get()?.id === id) notices.set(null);
  }, SHOWN_MS);
};

// what: takes back what was said, once it is no longer true: this one sentence, or whatever stands there.
export const hush = (text = notices.get()?.text) => {
  if (notices.get()?.text === text) notices.set(null);
};

export const useNotice = () => useSyncExternalStore(notices.subscribe, notices.get);
