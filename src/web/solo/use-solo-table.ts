import { useEffect, useState } from "react";

import type { Bank } from "#content/schema.ts";
import { DEFAULT_SETTINGS } from "#game/index.ts";
import { freshQuestions, keptQuestions } from "#web/offline/questions.ts";
import { SoloTable } from "#web/table/solo-table.ts";
import type { Table } from "#web/table/table.ts";

// why: one phone in the desert has no connection, so the questions that came with the page are enough to play.
const bundled = async (): Promise<{ bank: Bank; settings: typeof DEFAULT_SETTINGS }> => {
  const { bundledBank } = await import("#content/bundled.ts");
  return { bank: bundledBank, settings: DEFAULT_SETTINGS };
};

export const useSoloTable = () => {
  const [table, setTable] = useState<Table | null>(null);
  useEffect(() => {
    const opened: { table: Table | null; isOver: boolean } = { table: null, isOver: false };
    const open = async () => {
      const { bank, settings } = await freshQuestions().catch(keptQuestions).catch(bundled);
      if (opened.isOver) return;
      opened.table = new SoloTable(bank, settings);
      opened.table.open();
      setTable(opened.table);
    };
    void open();
    return () => {
      opened.isOver = true;
      opened.table?.close();
    };
  }, []);
  return table;
};
