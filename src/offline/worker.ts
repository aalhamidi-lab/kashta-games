export {};

declare const self: ServiceWorkerGlobalScope;
// what: the build puts the address of every file it made here.
declare const FILES: string[];

const NAME = "milh";
const PAGE = "/";
const PATIENCE_MS = 4000;

const pathOf = ({ url }: Request) => new URL(url).pathname;

// why: a file's name changes with its content, so what is already kept is never downloaded again.
const keepFiles = async () => {
  const cache = await caches.open(NAME);
  const kept = new Set((await cache.keys()).map(pathOf));
  await cache.addAll(FILES.filter(file => !kept.has(file)));
  // why: the page goes in last, so it never points to a file that is not kept yet.
  await cache.add(new Request(PAGE, { cache: "reload" }));
};

const dropOldFiles = async () => {
  const cache = await caches.open(NAME);
  const needed = new Set([PAGE, ...FILES]);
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
self.addEventListener("activate", event => event.waitUntil(dropOldFiles()));
self.addEventListener("fetch", event => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (request.method !== "GET" || origin !== self.location.origin || pathname.startsWith("/api/")) return;
  event.respondWith(request.mode === "navigate" ? freshPage(request) : keptFile(request));
});
