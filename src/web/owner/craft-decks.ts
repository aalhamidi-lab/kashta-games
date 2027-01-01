import { MAX_ALSO, MAX_ON_BALLOON, MAX_TOPIC } from "#content/schema.ts";
import type { DeckForm } from "#web/owner/decks.ts";
import { splitBy } from "#web/owner/split-by.ts";

export const CRAFT_DECK_FORMS: Record<"sketches" | "dials", DeckForm> = {
  sketches: {
    title: "كلمات «ارسمها!»",
    one: "كلمة",
    letter: "a",
    fields: [
      { name: "word", label: "الكلمة اللي تنرسم", max: MAX_TOPIC },
      {
        name: "alike",
        label: "أسماء ثانية لها",
        max: MAX_ALSO * (MAX_TOPIC + 2),
        hint: "مثل «موتر» للسيارة، وبين كل وحدة فاصلة. اللي يكتبها ينحسب له صح",
        isOptional: true,
      },
    ],
    rows: ({ sketches }) =>
      sketches.map(({ id, word, alike }) => ({
        id,
        title: word,
        note: alike.join("، "),
        draft: { word, alike: alike.join("، ") },
      })),
    item: ({ word, alike }) => ({ word, alike: splitBy(/[\n،,]/, alike) }),
  },
  dials: {
    title: "أطراف «قرّبت!»",
    one: "شريط",
    letter: "d",
    fields: [
      { name: "from", label: "الطرف الأول، مثل «بارد»", max: MAX_ON_BALLOON },
      { name: "to", label: "الطرف الثاني، مثل «حار»", max: MAX_ON_BALLOON },
    ],
    rows: ({ dials }) =>
      dials.map(({ id, from, to }) => ({ id, title: `${from} / ${to}`, note: "", draft: { from, to } })),
    item: ({ from, to }) => ({ from, to }),
  },
};
