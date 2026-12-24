import { once } from "node:events";
import { connect, createServer, type Socket } from "node:net";

import * as v from "valibot";

import { ADDRESS } from "./start.ts";

const PlaceSchema = v.object({ port: v.number() });

// what: an address that only one phone uses, and that can be cut off the way a phone loses the network in the desert.
export const openOwnLine = async () => {
  const { hostname, port } = new URL(ADDRESS);
  const sockets = new Set<Socket>();
  const keep = (socket: Socket) => {
    sockets.add(socket);
    socket.on("error", () => socket.destroy());
    socket.on("close", () => sockets.delete(socket));
  };
  const line = createServer(phone => {
    const site = connect(Number(port), hostname);
    keep(phone);
    keep(site);
    phone.pipe(site).pipe(phone);
  });
  line.listen(0, hostname);
  await once(line, "listening");
  const cut = async () => {
    line.close();
    for (const socket of sockets) socket.destroy();
    await once(line, "close");
  };
  return { address: `http://${hostname}:${v.parse(PlaceSchema, line.address()).port}`, cut };
};
