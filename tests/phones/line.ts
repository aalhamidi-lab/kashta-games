import { setTimeout as sleep } from "node:timers/promises";

import type { Page, WebSocketRoute } from "@playwright/test";

export const WEAK = "الاتصال ضعيف";

// what: a phone line that can go dead without telling anybody, the way it does between two hills.
export const lineOf = async (page: Page) => {
  const line = { isDead: false, opensAfter: 0, speaksAfter: 0 };
  const sockets = new Set<WebSocketRoute>();
  await page.routeWebSocket(/\/live/, async socket => {
    if (line.isDead) {
      await socket.close();
      return;
    }
    await sleep(line.opensAfter);
    const server = socket.connectToServer();
    socket.onMessage(message => {
      if (!line.isDead) server.send(message);
    });
    server.onMessage(async message => {
      await sleep(line.speaksAfter);
      if (!line.isDead) socket.send(message);
    });
    sockets.add(socket);
  });
  const comeBack = async ({ opensAfter = 0, speaksAfter = 0 } = {}) => {
    Object.assign(line, { isDead: false, opensAfter, speaksAfter });
    await Promise.all([...sockets].map(socket => socket.close()));
  };
  return { goDead: () => Object.assign(line, { isDead: true }), comeBack };
};
