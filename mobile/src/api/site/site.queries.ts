import { useQuery } from "@tanstack/react-query";

import { siteQueries } from "@/api/site/site.keys";

const HEARTBEAT_MS = 30_000;

export const useSite = (pid: string) => useQuery(siteQueries.labels(pid));

export const usePresence = (pid: string) => useQuery(siteQueries.presence(pid));

export const useHeartbeat = (pid: string) => {
  useQuery({ ...siteQueries.presence(pid), refetchInterval: HEARTBEAT_MS, notifyOnChangeProps: [] });
};
