import { useEffect, useState, useSyncExternalStore } from "react";

import { visit } from "#web/api.ts";
import { forget, remember } from "#web/home/recent-games.ts";
import { LiveTable } from "#web/table/live-table.ts";

export const useLiveTable = (code: string, doorKey: string | null, isScreen: boolean) => {
  const [table] = useState(() => new LiveTable(code, doorKey, isScreen));
  const { link, view, code: shown } = useSyncExternalStore(table.subscribe, table.getState);
  const title = view?.settings.title;
  useEffect(() => {
    void visit(true).catch(() => null);
    table.open();
    return table.close;
  }, [table]);
  useEffect(() => {
    if (title === undefined) return;
    remember(shown, code, title);
    document.title = title;
  }, [code, shown, title]);
  useEffect(() => {
    if (link === "noRoom" || link === "lastRoom") forget(code);
  }, [code, link]);
  return { table, link, hasView: view !== null };
};
