import { CLOSE } from "#protocol/messages.ts";
import { isIn, refusalFor } from "#server/door.ts";
import { siteOf, type Env } from "#server/env.ts";
import type { RoomRecord } from "#server/room-record.ts";

export const CALLER_HEADER = "x-caller";
export const DEVICE_HEADER = "x-device";

interface Visitor {
  device: string;
  caller: string;
  key: string | null;
  isScreen: boolean;
}

export const visitorFrom = ({ headers, url }: Request): Visitor => {
  const { searchParams } = new URL(url);
  return {
    device: headers.get(DEVICE_HEADER) ?? "",
    caller: headers.get(CALLER_HEADER) ?? "",
    key: searchParams.get("key"),
    isScreen: searchParams.has("screen"),
  };
};

const LAST_TRY = new Map<number | null, number>([
  [CLOSE.noRoom, CLOSE.lastRoom],
  [CLOSE.wrongKey, CLOSE.lastKey],
]);

const wrongGuess = (refusal: number | null, lastTry: number, left: number) => {
  if (left === 0) return CLOSE.tooMany;
  return left === 1 ? lastTry : refusal;
};

// what: why this visitor has to stay outside, or null. Only a code or a number that is wrong stays counted.
export const answerDoor = async (env: Env, current: () => RoomRecord | null, visitor: Visitor) => {
  const record = current();
  const { device, caller, key } = visitor;
  if (record !== null && isIn(record, device)) return null;
  const site = siteOf(env);
  const room = key !== null && record !== null && record.door.key !== null ? record.code : null;
  const { isAllowed, left } = await site.guess(device, caller, room);
  if (!isAllowed) return CLOSE.tooMany;
  const refusal = refusalFor(current(), device, key);
  const lastTry = LAST_TRY.get(refusal);
  if (lastTry !== undefined) return wrongGuess(refusal, lastTry, left);
  await site.guessedRight(device, caller, room);
  return refusal;
};
