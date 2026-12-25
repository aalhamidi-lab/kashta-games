import type { ReactNode } from "react";

import type { RoundView, SameView } from "#game/index.ts";
import { sameStatus } from "#web/stage/same/same-words.ts";
import { useView } from "#web/table/use-table.ts";
import { Fit } from "#web/tv/fit.tsx";
import { TvHead } from "#web/tv/tv-head.tsx";
import { TvSamePerson } from "#web/tv/tv-same-person.tsx";
import { useHandsSound } from "#web/tv/use-hands-sound.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/tv/tv-same.module.css";

const ONE_ROW = 7;
const TWO_ROWS = 16;

interface TvSameProps {
  round: RoundView;
  ask: SameView;
  note: string;
  clock: ReactNode;
}

export const TvSame = ({ round, ask, note, clock }: TvSameProps) => {
  const { people } = useView();
  useHandsSound();
  const here = people.filter(({ isGone }) => !isGone);
  return (
    <>
      <TvHead segment={round.segment} note={note} clock={clock} />
      <Fit>
        <h2 className={styles.text}>{ask.text}</h2>
        <p role="status" className={styles.status}>
          {sameStatus(ask, { isMe: null, isPlaying: false }, people)}
        </p>
        <ul
          className={cx(styles.crowd, here.length > ONE_ROW && styles.two, here.length > TWO_ROWS && styles.many)}
          aria-label="اللي مثل بعض"
        >
          {here.map(person => (
            <TvSamePerson key={person.id} person={person} isUp={ask.alike.includes(person.id)} />
          ))}
        </ul>
      </Fit>
    </>
  );
};
