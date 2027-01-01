export {};

declare const self: ServiceWorkerGlobalScope;
// what: the build puts here the address of every file it made, and how heavy each one is.
declare const FILES: [path: string, weight: number][];

// why: the page looks for these names in the cache to tell a player when everything is here, so both must agree.
const NAME = "milh";
const KEPT = "/kept/files";
const COMING = "/kept/coming";
const QUESTIONS = "/kept/questions";

const PAGE = "/";
const PATIENCE_MS = 4000;

const pathOf = ({ url }: Request) => new URL(url).pathname;

// why: a file's name changes with its content, so what is already kept is never downloaded again.
const keepFiles = async () => {
  const cache = await caches.open(NAME);
  const list = JSON.stringify(FILES);
  await cache.put(COMING, new Response(list));
  const kept = new Set((await cache.keys()).map(pathOf));
  // why: each is kept as soon as it arrives, so a network that comes and goes still gets to the end.
  await Promise.all(FILES.filter(([file]) => !kept.has(file)).map(async ([file]) => cache.add(file)));
  // why: the page goes in last, so it never points to a file that is not kept yet.
  await cache.add(new Request(PAGE, { cache: "reload" }));
  await cache.put(KEPT, new Response(list));
};

const dropOldFiles = async () => {
  const cache = await caches.open(NAME);
  const needed = new Set([PAGE, KEPT, COMING, QUESTIONS, ...FILES.map(([file]) => file)]);
  const old = (await cache.keys()).filter(request => !needed.has(pathOf(request)));
  await Promise.all(old.map(request => cache.delete(request)));
};

const giveUp = () =>
  new Promise<never>((_, fail) => {
    setTimeout(() => fail(new Error("the network is too slow")), PATIENCE_MS);
  });

// why: the page comes from the network whenever it answers, so nobody gets stuck on an old version.
const freshPage = async (request: Request) => {
  try {
    return await Promise.race([fetch(request), giveUp()]);
  } catch (error) {
    const kept = await caches.match(PAGE);
    if (kept === undefined) throw error;
    return kept;
  }
};

const keptFile = async (request: Request) => (await caches.match(request)) ?? fetch(request);

self.addEventListener("install", event => event.waitUntil(keepFiles()));
// why: a phone that runs out of room throws files away, and only the page can tell that some are gone.
self.addEventListener("message", event => event.waitUntil(keepFiles()));
self.addEventListener("activate", event => event.waitUntil(dropOldFiles()));
self.addEventListener("fetch", event => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (request.method !== "GET" || origin !== self.location.origin || pathname.startsWith("/api/")) return;
  event.respondWith(request.mode === "navigate" ? freshPage(request) : keptFile(request));
});
