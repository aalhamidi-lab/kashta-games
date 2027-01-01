import * as v from "valibot";

import { hasQuestions, openShelf, renewQuestions } from "#web/offline/questions.ts";
import { Store } from "#web/table/store.ts";

const LOOK_MS = 500;
const SLOW_MS = 8000;
const LOOK_AGAIN_MS = 5000;

const FilesSchema = v.array(v.tuple([v.string(), v.number()]));

export type Shelf = { state: "unknown" | "ready" | "stuck" | "slow" } | { state: "coming"; percent: number };

const store = new Store<Shelf>({ state: "unknown" });
const progress = { percent: -1, grewAt: 0 };

const readList = async (shelf: Cache, name: string) => {
  const list = await shelf.match(name);
  return list === undefined ? null : v.parse(FilesSchema, await list.json());
};

const shareKept = async (shelf: Cache, files: [string, number][]) => {
  const kept = new Set((await shelf.keys()).map(({ url }) => new URL(url).pathname));
  const weigh = (some: [string, number][]) => some.reduce((sum, [, weight]) => sum + weight, 0);
  return weigh(files.filter(([file]) => kept.has(file))) / Math.max(1, weigh(files));
};

// why: what is said here is read from the phone itself, and never from what was asked to be downloaded.
const look = async (): Promise<Shelf> => {
  const shelf = await openShelf();
  const kept = await readList(shelf, "/kept/files");
  const files = kept ?? (await readList(shelf, "/kept/coming")) ?? [];
  const share = await shareKept(shelf, files);
  if (kept !== null && share === 1 && (await hasQuestions())) return { state: "ready" };

  const percent = Math.min(99, Math.floor(share * 100));
  const now = performance.now();
  if (percent !== progress.percent) Object.assign(progress, { percent, grewAt: now });
  if (!navigator.onLine) return { state: "stuck" };
  return now - progress.grewAt > SLOW_MS ? { state: "slow" } : { state: "coming", percent };
};

// why: one that is installing is already at it, and one that works alone is told to fetch again what is gone.
const askWorker = async () => {
  await navigator.serviceWorker.register("/sw.js");
  const worker = await navigator.serviceWorker.getRegistration();
  if (worker === undefined) throw new Error("the browser refused the worker");
  if (worker.installing === null) (worker.waiting ?? worker.active)?.postMessage("keep");
};

const show = (shelf: Shelf) => {
  const before = store.get();
  if (JSON.stringify(before) !== JSON.stringify(shelf)) store.set(shelf);
};

const fill = async () => {
  if ((await look()).state !== "ready") await askWorker();
  await renewQuestions();
};

// why: what failed on a bad network is asked for again for as long as the page is open.
const watch = async () => {
  const shelf = await look();
  show(shelf);
  if (shelf.state === "ready") return;
  if (shelf.state === "slow") await fill().catch(() => null);
  window.setTimeout(() => void watch().catch(() => null), shelf.state === "coming" ? LOOK_MS : LOOK_AGAIN_MS);
};

// why: some browsers forbid it in private windows, and the game works without it while there is a connection.
export const keepForOffline = async () => {
  if (!("serviceWorker" in navigator) || !("caches" in window)) return;
  window.addEventListener("online", () => void fill().catch(() => null));
  await navigator.serviceWorker.register("/sw.js").catch(() => null);
  void fill().catch(() => null);
  await watch().catch(() => null);
};

export const { subscribe, get: getShelf } = store;
