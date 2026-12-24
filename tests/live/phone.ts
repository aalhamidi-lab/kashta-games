import { inject } from "vitest";

import { Phone } from "./pretend-phone.ts";

export const newPhone = () => new Phone(inject("address")).visit();

export const setLiveTable = async (...names: string[]) => {
  const host = await newPhone();
  const code = await host.openRoom();
  await host.connect(code);
  const players = await Promise.all(
    names.map(async name => {
      const phone = await (await newPhone()).connect(code);
      await phone.send({ type: "join", name, isReturning: false });
      return phone;
    })
  );
  return { code, host, players };
};
