import { DECKS, type Deck } from "#content/edits.ts";
import type { Segment } from "#game/index.ts";
import { GROUPS, SEGMENT_NAME, type Group } from "#web/copy/segments.ts";

const GROUP_DECKS: Record<Group, readonly Deck[]> = {
  warmups: ["hellos", "habits", "tastes"],
  contests: [
    "questions",
    "prophets",
    "balloons",
    "places",
    "towns",
    "words",
    "lines",
    "sights",
    "searches",
    "outsiders",
    "taboos",
    "bombs",
    "bluffs",
    "sketches",
    "dials",
  ],
  shares: ["polls", "topics", "stories", "wisdom", "openings", "tales"],
};

const DECK_SEGMENTS: Record<Deck, readonly Segment[]> = {
  questions: ["quiz", "fast", "sure", "verse"],
  balloons: ["balloons"],
  places: ["globe"],
  words: ["word", "dish"],
  lines: ["line"],
  towns: ["land"],
  prophets: ["prophet"],
  sights: ["recall"],
  searches: ["search"],
  outsiders: ["outsider"],
  taboos: ["taboo"],
  bombs: ["bomb"],
  bluffs: ["bluff"],
  sketches: ["sketch"],
  dials: ["dial"],
  openings: ["funny"],
  tales: ["tale"],
  topics: ["talk"],
  stories: ["story"],
  wisdom: ["wisdom"],
  polls: ["poll"],
  habits: ["same"],
  hellos: ["hello"],
  tastes: ["mates"],
};

// what: the decks of each group, and apart from them those that nothing in the game shows now.
export const deckGroups = (removed: readonly Segment[]) => {
  const isShown = (deck: Deck) => DECK_SEGMENTS[deck].some(segment => !removed.includes(segment));
  const shown = GROUPS.map(group => ({ group, decks: GROUP_DECKS[group].filter(isShown) }));
  const hidden = { group: "removed" as const, decks: DECKS.filter(deck => !isShown(deck)) };
  return [...shown, hidden].filter(({ decks }) => decks.length > 0);
};

const namesOf = (segments: readonly Segment[]) => segments.map(segment => `«${SEGMENT_NAME[segment]}»`).join(" و");

// what: tells the owner where their words turn up in the game.
export const whereShown = (deck: Deck, removed: readonly Segment[]) => {
  const shown = DECK_SEGMENTS[deck].filter(segment => !removed.includes(segment));
  if (shown.length > 0) return `تطلع في ${namesOf(shown)}`;
  return `ما تطلع الحين، لأن ${namesOf(DECK_SEGMENTS[deck])} محذوفة. ترجع معها من «الفقرات»`;
};
