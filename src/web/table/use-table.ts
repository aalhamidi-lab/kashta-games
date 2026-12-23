import { createContext, use, useSyncExternalStore } from "react";

import type { Command, PersonView } from "#game/index.ts";
import { REFUSAL_TEXT } from "#web/copy/messages.ts";
import type { Table } from "#web/table/table.ts";
import { say } from "#web/ui/notices.ts";

export const TableContext = createContext<Table | null>(null);

export const useTable = () => {
  const table = use(TableContext);
  if (table === null) throw new Error("this part of the page belongs inside a game");
  return table;
};

export const useTableState = () => {
  const { subscribe, getState } = useTable();
  return useSyncExternalStore(subscribe, getState);
};

export const useView = () => {
  const { view } = useTableState();
  if (view === null) throw new Error("this part of the page needs a game that has loaded");
  return view;
};

export const useMe = (): PersonView | null => {
  const { me, people } = useView();
  return people.find(({ id }) => id === me) ?? null;
};

// what: plays a move, and tells the person in words when the game refuses it.
export const useAct = () => {
  const table = useTable();
  return async (command: Command) => {
    const refusal = await table.act(command);
    // why: "moved on" only means two people pressed the same button, so there is nothing to tell.
    if (refusal !== null && refusal !== "movedOn") say(REFUSAL_TEXT[refusal]);
    return refusal;
  };
};
