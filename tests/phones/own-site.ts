import { createServer, request as ask, type IncomingMessage } from "node:http";
import { buffer } from "node:stream/consumers";

import { test } from "@playwright/test";

import { ADDRESS } from "./start.ts";

type Answer = (body: Buffer) => string;

const askSite = async (address: string, { method = "GET", headers, url = "/" }: IncomingMessage) =>
  new Promise<IncomingMessage>((resolve, reject) => {
    const host = new URL(address).host;
    const plain = { ...headers, host, "accept-encoding": "identity" };
    ask(new URL(url, address), { method, headers: plain }, resolve).on("error", reject).end();
  });

// why: WebKit breaks down when a test tells it that it is offline, and a server that is gone is what a desert has.
export const openOwnSite = async (baseURL: string) => {
  const site = { missing: "", changed: new Map<string, Answer>() };
  const server = createServer((incoming, outgoing) => {
    const { url = "/" } = incoming;
    if (site.missing !== "" && url.includes(site.missing)) {
      incoming.socket.destroy();
      return;
    }
    void askSite(baseURL, incoming).then(async answer => {
      const body = await buffer(answer);
      const { "content-length": _, "transfer-encoding": __, ...headers } = answer.headers;
      outgoing.writeHead(answer.statusCode ?? 500, headers).end(site.changed.get(url)?.(body) ?? body);
    });
  });
  await new Promise<void>(resolve => {
    server.listen(0, "127.0.0.1", resolve);
  });
  const place = server.address();
  if (place === null || typeof place === "string") throw new Error("the site has no port");
  const goAway = () => {
    server.close();
    server.closeAllConnections();
  };
  return { address: `http://127.0.0.1:${place.port}`, site, goAway };
};

export const ownSite = test.extend<{ own: Awaited<ReturnType<typeof openOwnSite>> }>({
  own: async ({ baseURL }, run) => {
    const own = await openOwnSite(baseURL ?? ADDRESS);
    await run(own);
    own.goAway();
  },
});
