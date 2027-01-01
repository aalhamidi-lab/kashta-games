import type { Watchers } from "#protocol/messages.ts";
import { counted, type CountedNoun } from "#web/copy/arabic.ts";

const PHONES: CountedNoun = { one: "جوال واحد", two: "جوالين", few: "جوالات", many: "جوال" };
const SCREENS: CountedNoun = { one: "شاشة وحدة", two: "شاشتين", few: "شاشات", many: "شاشة" };

export const watchersIn = ({ phones, screens }: Watchers) => phones + screens;

export const watchersText = ({ phones, screens }: Watchers) => {
  const parts = [phones > 0 && counted(phones, PHONES), screens > 0 && counted(screens, SCREENS)];
  const named = parts.filter(part => part !== false);
  return named.length === 0 ? null : `المتفرجين الحين: ${named.join(" و")}`;
};
