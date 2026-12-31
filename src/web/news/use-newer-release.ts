import { useEffect, useSyncExternalStore } from "react";

import { newerRelease, watchForRelease } from "#web/news/newer-release.ts";

export const useNewerRelease = () => {
  useEffect(watchForRelease, []);
  return useSyncExternalStore(newerRelease.subscribe, newerRelease.get);
};
