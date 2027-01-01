import {
  BANNED_WORDS,
  BOMB_WRONG,
  FEWEST_DECOYS,
  MOST_ALIKE,
  MOST_DECOYS,
  FEWEST_SEARCHED,
  FEWEST_SECRETS,
  MOST_SECRETS,
  LONGEST_SEARCHED,
  MOST_SEARCHED,
  MAX_CLUES,
  MAX_ON_BALLOON,
  MAX_SIGHTS,
  MAX_SHORT,
  MAX_TEXT,
  MAX_TOPIC,
  MIN_SIGHTS,
} from "#content/schema.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { CRAFT_DECK_FORMS } from "#web/owner/craft-decks.ts";
import type { DeckForm } from "#web/owner/decks.ts";
import { splitBy } from "#web/owner/split-by.ts";

// why: a clue may hold a comma of its own, so the clues are one to a line.
const lines = (text = "") => splitBy(/\n/, text);

type NewDeck =
  | "towns"
  | "prophets"
  | "sights"
  | "searches"
  | "outsiders"
  | "taboos"
  | "bombs"
  | "bluffs"
  | "sketches"
  | "dials";

export const NEW_DECK_FORMS: Record<NewDeck, DeckForm> = {
  towns: {
    title: "أماكن «ربوع بلادي»",
    one: "مكان",
    letter: "r",
    fields: [
      { name: "place", label: "اسم المكان", max: MAX_TOPIC },
      { name: "hint", label: "التلميح", max: MAX_SHORT },
    ],
    rows: ({ towns }) => towns.map(({ id, place, hint }) => ({ id, title: place, note: hint, draft: { place, hint } })),
    item: ({ place, hint }) => ({ place, hint }),
  },
  prophets: {
    title: "تلميحات «من النبي؟»",
    one: "نبي",
    letter: "n",
    fields: [
      { name: "name", label: "اسم النبي", max: MAX_ON_BALLOON },
      {
        name: "clues",
        label: "التلميحات",
        max: MAX_CLUES * (MAX_TEXT + 1),
        hint: `كل تلميح في سطر، من الأصعب إلى الأسهل، وأكثرها ${arabicNumber(MAX_CLUES)}`,
        isLong: true,
      },
      { name: "reference", label: "المرجع", max: MAX_TEXT, isLong: true },
    ],
    rows: ({ prophets }) =>
      prophets.map(({ id, name, clues, reference }) => ({
        id,
        title: name,
        note: clues.at(-1) ?? "",
        draft: { name, clues: clues.join("\n"), reference },
      })),
    item: ({ name, clues, reference }) => ({ name, clues: lines(clues), reference }),
  },
  searches: {
    title: "كلمات «وين الكلمة؟»",
    one: "موضوع",
    letter: "z",
    fields: [
      { name: "topic", label: "الموضوع", max: MAX_TOPIC },
      {
        name: "words",
        label: "الكلمات",
        max: MOST_SEARCHED * (LONGEST_SEARCHED + 2),
        hint: `من ${arabicNumber(FEWEST_SEARCHED)} إلى ${arabicNumber(MOST_SEARCHED)} كلمة، وبين كل وحدة فاصلة. كل كلمة من ٣ إلى ${arabicNumber(LONGEST_SEARCHED)} حروف بدون مسافة`,
        isLong: true,
      },
    ],
    rows: ({ searches }) =>
      searches.map(({ id, topic, words }) => ({
        id,
        title: topic,
        note: words.join("، "),
        draft: { topic, words: words.join("، ") },
      })),
    item: ({ topic, words }) => ({ topic, words: splitBy(/[\n،,]/, words) }),
  },
  outsiders: {
    title: "كلمات «برا السالفة»",
    one: "موضوع",
    letter: "v",
    fields: [
      { name: "topic", label: "الموضوع", max: MAX_TOPIC },
      {
        name: "words",
        label: "الكلمات",
        max: MOST_SECRETS * (MAX_ON_BALLOON + 2),
        hint: `من ${arabicNumber(FEWEST_SECRETS)} إلى ${arabicNumber(MOST_SECRETS)} كلمة، وبين كل وحدة فاصلة. تطلع وحدة منها، واللي برا السالفة يختارها من ٦`,
        isLong: true,
      },
    ],
    rows: ({ outsiders }) =>
      outsiders.map(({ id, topic, words }) => ({
        id,
        title: topic,
        note: words.join("، "),
        draft: { topic, words: words.join("، ") },
      })),
    item: ({ topic, words }) => ({ topic, words: splitBy(/[\n،,]/, words) }),
  },
  taboos: {
    title: "كلمات «قول بس لا تقول»",
    one: "كلمة",
    letter: "x",
    fields: [
      { name: "word", label: "الكلمة", max: MAX_TOPIC },
      {
        name: "banned",
        label: "الكلمات الممنوعة",
        max: BANNED_WORDS * (MAX_TOPIC + 2),
        hint: `${arabicNumber(BANNED_WORDS)} كلمات، وبين كل وحدة فاصلة`,
      },
    ],
    rows: ({ taboos }) =>
      taboos.map(({ id, word, banned }) => ({
        id,
        title: word,
        note: banned.join("، "),
        draft: { word, banned: banned.join("، ") },
      })),
    item: ({ word, banned }) => ({ word, banned: splitBy(/[\n،,]/, banned) }),
  },
  bombs: {
    title: "أسئلة «القنبلة»",
    one: "سؤال",
    letter: "j",
    fields: [
      { name: "text", label: "السؤال", max: MAX_SHORT, hint: "قصير ينقري في ثانية" },
      { name: "answer", label: "الجواب الصحيح", max: MAX_ON_BALLOON },
      {
        name: "wrong",
        label: "الأجوبة الغلط",
        max: BOMB_WRONG * (MAX_ON_BALLOON + 2),
        hint: `${arabicNumber(BOMB_WRONG)} أجوبة، وبين كل واحد فاصلة`,
      },
    ],
    rows: ({ bombs }) =>
      bombs.map(({ id, text, answer, wrong }) => ({
        id,
        title: text,
        note: answer,
        draft: { text, answer, wrong: wrong.join("، ") },
      })),
    item: ({ text, answer, wrong }) => ({ text, answer, wrong: splitBy(/[\n،,]/, wrong) }),
  },
  bluffs: {
    title: "أسئلة «مشّها عليهم!»",
    one: "سؤال",
    letter: "f",
    fields: [
      { name: "text", label: "السؤال", max: MAX_TEXT, isLong: true },
      { name: "answer", label: "الجواب الصحيح", max: MAX_TOPIC },
      {
        name: "alike",
        label: "أجوبة بنفس المعنى",
        max: MOST_ALIKE * (MAX_TOPIC + 2),
        hint: "كل واحد في سطر. اللي يكتبها يقول له الموقع يكتب غيرها",
        isLong: true,
        isOptional: true,
      },
      {
        name: "decoys",
        label: "أجوبة من عندنا",
        max: MOST_DECOYS * (MAX_TOPIC + 2),
        hint: `من ${arabicNumber(FEWEST_DECOYS)} إلى ${arabicNumber(MOST_DECOYS)}، كل واحد في سطر. تطلع إذا كان اللاعبين قليلين`,
        isLong: true,
      },
      { name: "reference", label: "المرجع", max: MAX_TEXT, isOptional: true },
    ],
    rows: ({ bluffs }) =>
      bluffs.map(({ id, text, answer, alike, decoys, reference }) => ({
        id,
        title: text,
        note: answer,
        draft: { text, answer, alike: alike.join("\n"), decoys: decoys.join("\n"), reference },
      })),
    item: ({ text, answer, alike = "", decoys, reference = "" }) => ({
      ...{ text, answer, reference },
      alike: lines(alike),
      decoys: lines(decoys),
    }),
  },
  ...CRAFT_DECK_FORMS,
  sights: {
    title: "صور «تذكّر»",
    one: "مجموعة صور",
    letter: "m",
    fields: [
      { name: "topic", label: "المجموعة", max: MAX_TOPIC },
      {
        name: "items",
        label: "الصور",
        max: MAX_SIGHTS * (MAX_ON_BALLOON + 2),
        hint: `كل صورة إيموجي واسمها، مثل «⛺ خيمة»، وبين كل وحدة فاصلة. من ${arabicNumber(MIN_SIGHTS)} إلى ${arabicNumber(MAX_SIGHTS)}`,
        isLong: true,
      },
    ],
    rows: ({ sights }) =>
      sights.map(({ id, topic, items }) => ({
        id,
        title: topic,
        note: items.join("، "),
        draft: { topic, items: items.join("، ") },
      })),
    item: ({ topic, items }) => ({ topic, items: splitBy(/[\n،,]/, items) }),
  },
};
