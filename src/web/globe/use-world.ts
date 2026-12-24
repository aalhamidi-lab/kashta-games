import { useEffect, useSyncExternalStore } from "react";
import * as v from "valibot";

import { WorldFileSchema } from "#web/globe/world-file.ts";
import worldUrl from "#web/globe/world.json?url";
import { worldFrom, type World } from "#web/globe/world.ts";
import { Store } from "#web/table/store.ts";
import { useTable } from "#web/table/use-table.ts";

const RETRY_MS = 1500;

const world = new Store<World | null>(null);
const fetching = { hasBegun: false };

const load = async () => {
  try {
    const answer = await fetch(worldUrl);
    world.set(worldFrom(v.parse(WorldFileSchema, await answer.json())));
  } catch {
    // why: a weak line drops it now and then, and without the map there is nothing to press.
    window.setTimeout(() => void load(), RETRY_MS);
  }
};

// why: the map weighs as much as a picture, so it is fetched when it is needed and not with the page.
const fetchWorld = () => {
  if (fetching.hasBegun) return;
  fetching.hasBegun = true;
  void load();
};

export const useWorld = () => {
  useEffect(fetchWorld, []);
  return useSyncExternalStore(world.subscribe, world.get);
};

// what: fetches the map while the table still hears how the segment is played.
export const useWorldAhead = () => {
  const { subscribe, getState } = useTable();
  useEffect(() => {
    const look = () => {
      if (getState().view?.segment === "globe") fetchWorld();
    };
    look();
    return subscribe(look);
  }, [subscribe, getState]);
};
