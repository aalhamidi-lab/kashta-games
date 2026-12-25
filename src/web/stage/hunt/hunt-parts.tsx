import type { HuntView } from "#game/index.ts";
import { RightWords } from "#web/stage/balloons/right-words.tsx";
import { SkyTopic } from "#web/stage/balloons/sky-topic.tsx";
import { Sky } from "#web/stage/balloons/sky.tsx";
import type { Outcome } from "#web/stage/hunt/use-hits.ts";
import { Beaten } from "#web/stage/whack/beaten.tsx";
import { Pots } from "#web/stage/whack/pots.tsx";
import { Wanted } from "#web/stage/whack/wanted.tsx";

interface Tools {
  outcomeOf: (place: number) => Outcome | null;
  onHit: ((place: number) => void) | undefined;
}

// what: what the two games do not share: what to hit, where it comes up, and what is left to see at the end.
export const huntParts = (ask: HuntView, reader: string | null, tools: Tools) =>
  ask.kind === "balloons"
    ? { goal: <SkyTopic ask={ask} />, field: <Sky ask={ask} {...tools} />, end: <RightWords ask={ask} /> }
    : {
        goal: ask.isRevealed ? null : <Wanted ask={ask} reader={reader} />,
        field: <Pots ask={ask} reader={reader} {...tools} />,
        end: <Beaten ask={ask} />,
      };
