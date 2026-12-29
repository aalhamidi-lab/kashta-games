import { useEffect, useState } from "react";

import type { Overview } from "#protocol/owner.ts";
import { RequestError } from "#web/api.ts";
import { requestText } from "#web/copy/messages.ts";
import { fetchOverview, signIn, signOut } from "#web/owner/owner-api.ts";
import { hush, say } from "#web/ui/notices.ts";

type Door = "opening" | "locked" | "noPin" | "broken" | "open";

const DOORS: Record<string, Door> = { notOwner: "locked", noPin: "noPin" };

const reasonOf = (error: unknown) => (error instanceof RequestError ? error.reason : "unknown");

const load = async (): Promise<{ door: Door; overview: Overview | null }> => {
  try {
    return { door: "open", overview: await fetchOverview() };
  } catch (error) {
    return { door: DOORS[reasonOf(error)] ?? "broken", overview: null };
  }
};

const OPENING: Awaited<ReturnType<typeof load>> = { door: "opening", overview: null };

// what: a change the owner asked for. It resolves to whether the server took it.
export type Change = (work: () => Promise<Overview>, done: string) => Promise<boolean>;

export const useOwner = () => {
  const [{ door, overview }, setPage] = useState(OPENING);

  useEffect(() => {
    const visit = { isOver: false };
    const open = async () => {
      const page = await load();
      if (!visit.isOver) setPage(page);
    };
    void open();
    return () => {
      visit.isOver = true;
    };
  }, []);

  const complain = (error: unknown) => {
    const reason = reasonOf(error);
    say(requestText(reason));
    if (reason === "notOwner") setPage({ door: "locked", overview: null });
  };
  const enter = async (pin: string) => {
    try {
      await signIn(pin);
      hush();
      setPage(await load());
    } catch (error) {
      complain(error);
    }
  };
  const exit = async () => {
    await signOut().catch(complain);
    setPage({ door: "locked", overview: null });
  };
  const change: Change = async (work, done) => {
    try {
      setPage({ door: "open", overview: await work() });
      if (done !== "") say(done, "done");
      return true;
    } catch (error) {
      complain(error);
      return false;
    }
  };
  return { door, overview, enter, exit, change };
};
