import type { ReactNode } from "react";

import type { PartyKind } from "#game/index.ts";
import { StageName } from "#web/stage/stage-name.tsx";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";

import own from "#web/stage/party/party.module.css";
import styles from "#web/stage/stage.module.css";

interface PartyHeadProps {
  segment: PartyKind;
  note: string;
  // why: with many names to press, a small phone needs the room more than the title.
  isBrief?: boolean;
  children?: ReactNode;
}

export const PartyHead = ({ segment, note, isBrief = false, children }: PartyHeadProps) => (
  <>
    <header className={cx(styles.head, isBrief && own.brief)}>
      <Art name={`segment-${segment}`} className={styles.art} />
      <StageName segment={segment} />
      <p className={styles.count}>{note}</p>
    </header>
    {children}
  </>
);
