import { api } from "@/api/lib/client";
import type { Presence, Site } from "@/api/site/site.types";

export const fetchSite = (pid: string, signal: AbortSignal) => api.get<Site>("/api/ping", { query: { pid }, signal });

export const sendHeartbeat = (pid: string, signal: AbortSignal) => api.post<Presence>("/api/hb", { pid }, { signal });
