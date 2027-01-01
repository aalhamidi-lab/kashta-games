import { PROTOCOL } from "#protocol/messages.ts";

export const addressOf = (code: string, key: string | null, isScreen: boolean) => {
  const { protocol, host } = window.location;
  const address = `${protocol === "https:" ? "wss" : "ws"}://${host}/api/rooms/${code}/live?protocol=${PROTOCOL}`;
  return `${address}${isScreen ? "&screen" : ""}${key === null ? "" : `&key=${key}`}`;
};
