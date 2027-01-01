import { useSyncExternalStore } from "react";

import { isCode, isKey, tidyCode } from "#protocol/codes.ts";

export type Route =
  | { page: "home" | "solo" | "owner" | "news" | "badCode" }
  | { page: "room"; code: string; doorKey: string | null }
  | { page: "tv"; code: string | null; doorKey: string | null };

const routeFor = ({ pathname, search, hash }: Location): Route => {
  if (pathname === "/admin" || hash === "#admin") return { page: "owner" };
  if (pathname === "/solo") return { page: "solo" };
  if (pathname === "/news") return { page: "news" };
  const asked = new URLSearchParams(search);
  const code = tidyCode(asked.get("g") ?? "");
  const key = tidyCode(asked.get("k") ?? "");
  const doorKey = isKey(key) ? key : null;
  if (pathname === "/tv") return { page: "tv", code: isCode(code) ? code : null, doorKey };
  if (code === "") return { page: "home" };
  return isCode(code) ? { page: "room", code, doorKey } : { page: "badCode" };
};

const subscribe = (listener: () => void) => {
  window.addEventListener("popstate", listener);
  return () => window.removeEventListener("popstate", listener);
};

const address = () => window.location.href;

export const goTo = (path: string) => {
  window.history.pushState(null, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
  window.scrollTo(0, 0);
};

export const useRoute = () => {
  useSyncExternalStore(subscribe, address);
  return routeFor(window.location);
};
