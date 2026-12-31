import type { ReactNode } from "react";

import type { RoundView, SearchView } from "#game/index.ts";
import { HiddenBoard } from "#web/stage/search/hidden-board.tsx";
import { SearchBoard } from "#web/stage/search/search-board.tsx";
import { SearchWords } from "#web/stage/search/search-words.tsx";
import { nextIn } from "#web/stage/turn/turn-call.ts";
import { Fit } from "#web/tv/fit.tsx";
import { TvHead } from "#web/tv/tv-head.tsx";
import { TvHunters } from "#web/tv/tv-hunters.tsx";
import { TvTurnVerdict } from "#web/tv/tv-turn-verdict.tsx";
import { TvVerdict } from "#web/tv/tv-verdict.tsx";
import { cx } from "#web/ui/cx.ts";

import stage from "#web/tv/tv-round.module.css";
import styles from "#web/tv/tv-search.module.css";

interface TvSearchProps {
  round: RoundView;
  ask: SearchView;
  note: string;
  clock: ReactNode;
}

const endOf = (ask: SearchView, next: string | undefined) =>
  ask.player === null ? <TvVerdict ask={ask} segment="search" /> : <TvTurnVerdict ask={ask} next={next} />;

// what: the same letters that everyone has on their phone, with who found how much, and never where.
export const TvSearch = ({ round, ask, note, clock }: TvSearchProps) => (
  <>
    <TvHead segment="search" note={note} clock={clock} />
    <Fit>
      <div className={styles.row}>
        <div className={cx(stage.card, styles.card)}>
          <h2 className={stage.question}>{ask.topic}</h2>
          <SearchWords ask={ask} />
        </div>
        {ask.isHidden ? <HiddenBoard player={ask.player} /> : <SearchBoard ask={ask} />}
      </div>
    </Fit>
    {ask.isRevealed ? endOf(ask, nextIn(round)) : <TvHunters ask={ask} />}
  </>
);
