import type { Settings } from "#game/settings.ts";
import type { Game } from "#game/types.ts";

export const newGame = (settings: Settings, hosts: string[]): Game => ({
  settings,
  hosts,
  people: [],
  segment: "idle",
  stage: null,
  used: {
    questions: [],
    talk: [],
    stories: [],
    wisdom: [],
    polls: [],
    habits: [],
    hellos: [],
    tastes: [],
    words: [],
    lines: [],
    balloons: [],
    places: [],
    towns: [],
    prophets: [],
    sights: [],
    searches: [],
    signs: [],
  },
  lastSpeaker: null,
  ledger: [],
  played: {},
  evening: null,
});
