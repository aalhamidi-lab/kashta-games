import { observable } from "@legendapp/state";

import { persist } from "@/lib/storage";
import { DEFAULT_SETTINGS, type Settings } from "@/modules/content";
import { newGame, type Game } from "@/modules/game";

const RATING_SECONDS = 30;

interface SoloState {
  game: Game;
  names: string[];
  settings: Settings;
}

// why: on one phone the group agrees on a rating out loud, which takes longer than each tapping their own.
const initialState = (): SoloState => ({
  game: newGame(),
  names: [],
  settings: { ...DEFAULT_SETTINGS, rtime: RATING_SECONDS },
});

export const solo$ = observable<SoloState>(initialState());

persist(solo$, "solo");
