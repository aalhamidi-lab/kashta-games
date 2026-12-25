const START = "2026-12-26";

interface Storage {
  kv: { get: (name: string) => unknown; put: (name: string, value: string) => void };
  sql: { exec: (query: string) => unknown };
}

// why: the owner asked for empty numbers before showing the site to people. It happens once, and leaves the content alone.
export const startFresh = ({ kv, sql }: Storage) => {
  if (kv.get("start") === START) return;
  sql.exec("DELETE FROM days WHERE what IN ('games', 'players')");
  sql.exec("DELETE FROM rooms");
  kv.put("start", START);
};
