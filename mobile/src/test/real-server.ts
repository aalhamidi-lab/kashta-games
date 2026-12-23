// what: the game's own server, run inside a test on an empty store, so the app is checked against what it will meet.
import { jest, spyOn } from "bun:test";

import { isRecord } from "@/utils/json";

type Handler = (request: Request, context: { ip: string }) => Promise<Response>;

interface Store {
  setJSON: (key: string, value: unknown) => Promise<unknown>;
}

type Network = "up" | "down" | "busy" | "losing replies";

const STEP_MS = 50;

const isServer = (module: unknown): module is { default: Handler } =>
  isRecord(module) && typeof module.default === "function";

const isStoreMaker = (module: unknown): module is { memStore: () => Store } =>
  isRecord(module) && typeof module.memStore === "function";

const checked = <Module>(module: unknown, isExpected: (module: unknown) => module is Module) => {
  if (!isExpected(module)) throw new Error("the server no longer exports what the tests need");
  return module;
};

const nextTurn = () =>
  new Promise(resolve => {
    setImmediate(resolve);
  });

export const startServer = async (content: Record<string, unknown>) => {
  const { default: handle } = checked(require("../../../server/api.mjs"), isServer);
  const store = checked(require("../../../dev/memstore.mjs"), isStoreMaker).memStore();
  await store.setJSON("content", content);
  Object.assign(globalThis, { __kashtaStore: store });

  const asked: string[] = [];
  let network: Network = "up";
  let onTheWay = 0;
  let held: { path: string; release: Promise<void> } | null = null;

  const answer = async (request: Request) => {
    onTheWay += 1;
    try {
      return await handle(request, { ip: "test" });
    } finally {
      onTheWay -= 1;
    }
  };

  const reach = async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    asked.push(`${request.method} ${new URL(request.url).pathname}`);
    if (network === "down") throw new TypeError("Network request failed");
    if (network === "busy") return new Response(null, { status: 503 });

    const reply = await answer(request);
    if (held !== null && request.url.includes(held.path)) await held.release;
    if (network === "losing replies") throw new TypeError("Network request failed");
    return reply;
  };
  const fetchSpy = spyOn(globalThis, "fetch").mockImplementation(Object.assign(reach, { preconnect: () => undefined }));
  jest.useFakeTimers();

  const answerAll = async (): Promise<void> => {
    await nextTurn();
    if (onTheWay > 0) await answerAll();
  };

  const pass = async (ms: number): Promise<void> => {
    jest.advanceTimersByTime(Math.min(ms, STEP_MS));
    await answerAll();
    if (ms > STEP_MS) await pass(ms - STEP_MS);
  };

  return {
    timesAsked: (request: string) => asked.filter(line => line === request).length,
    forgetAsked: () => {
      asked.length = 0;
    },
    pass,
    setNetwork: (next: Network) => {
      network = next;
    },
    holdReplies: (path: string) => {
      const { promise, resolve } = Promise.withResolvers<void>();
      held = { path, release: promise };
      return () => {
        held = null;
        resolve();
      };
    },
    stop: () => {
      fetchSpy.mockRestore();
      jest.useRealTimers();
    },
  };
};
