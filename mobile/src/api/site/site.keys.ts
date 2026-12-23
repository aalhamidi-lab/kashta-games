import { queryOptions } from "@tanstack/react-query";

import { fetchSite, sendHeartbeat } from "@/api/site/site.requests";

export const siteQueries = {
  all: () => ["site"] as const,

  labels: (pid: string) =>
    queryOptions({
      queryKey: [...siteQueries.all(), "labels", pid],
      queryFn: ({ signal }) => fetchSite(pid, signal),
    }),

  presence: (pid: string) =>
    queryOptions({
      queryKey: [...siteQueries.all(), "presence", pid],
      queryFn: ({ signal }) => sendHeartbeat(pid, signal),
      retry: false,
      meta: { persist: false },
    }),
};
