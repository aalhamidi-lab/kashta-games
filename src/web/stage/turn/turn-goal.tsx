import type { HuntView } from "#game/index.ts";
import { readerOf } from "#web/stage/hunt/hunt-view.ts";
import { wantedName } from "#web/stage/whack/wanted-words.ts";
import { useView } from "#web/table/use-table.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/countdown.module.css";

const ORDER = { balloons: "افقع", whack: "اجلد" } as const;

// what: what to hit first, for everyone to read before it comes up.
export const TurnGoal = ({ ask }: { ask: HuntView }) => {
  const reader = readerOf(ask, useView());
  const head = ask.kind === "whack" ? ask.heads[ask.signs[0]?.head ?? 0] : undefined;
  return (
    <>
      <p className={styles.hint}>{ORDER[ask.kind]}</p>
      <h1 className={styles.label}>
        {head !== undefined && <Face face={head.face} />}
        {ask.kind === "balloons" && ask.topic}
        {head !== undefined && wantedName(head, reader)}
      </h1>
    </>
  );
};
