import { useSyncExternalStore } from "react";

import { isCode } from "#protocol/messages.ts";

export type Route =
  | { page: "home" | "solo" | "owner" | "badCode" }
  | { page: "room"; code: string }
  | { page: "tv"; code: string | null };

const routeFor = ({ pathname, search, hash }: Location): Route => {
  if (pathname === "/admin" || hash === "#admin") return { page: "owner" };
  if (pathname === "/solo") return { page: "solo" };
  const code = new URLSearchParams(search).get("g")?.trim().toUpperCase() ?? "";
  if (pathname === "/tv") return { page: "tv", code: isCode(code) ? code : null };
  if (code === "") return { page: "home" };
  return isCode(code) ? { page: "room", code } : { page: "badCode" };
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
