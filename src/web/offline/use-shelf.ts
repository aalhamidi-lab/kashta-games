import { useSyncExternalStore } from "react";

import { getShelf, subscribe } from "#web/offline/shelf.ts";

export const useShelf = () => useSyncExternalStore(subscribe, getShelf);
