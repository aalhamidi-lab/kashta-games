import type { Outcome } from "#game/types.ts";

export interface Choosing {
  votes: Record<string, string>;
  // why: many choose and forget the button under it, and what they chose has to count when the time is over.
  leans: Record<string, string>;
}

// what: notes what somebody has chosen and not sent yet, if it is something they could send.
export const leanOn = (
  { leans }: Choosing,
  [person, choice]: [person: string, choice: string],
  sent: Outcome,
  note: (change: Pick<Choosing, "leans">) => Outcome
): Outcome => (typeof sent === "string" ? sent : note({ leans: { ...leans, [person]: choice } }));

export const withLeans = ({ votes, leans }: Choosing): Choosing => ({ votes: { ...leans, ...votes }, leans: {} });
