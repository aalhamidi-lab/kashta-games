import type { OutsiderView } from "#game/index.ts";
import { CaughtCard } from "#web/stage/party/caught-card.tsx";
import { PairCard } from "#web/stage/party/pair-card.tsx";
import { partyClock, partyNote } from "#web/stage/party/party-clock.ts";
import { catchersText, caughtTitle, guessText, nameOf } from "#web/stage/party/party-words.ts";
import { useView } from "#web/table/use-table.ts";
import { Fit } from "#web/tv/fit.tsx";
import { TvGather } from "#web/tv/tv-gather.tsx";
import { TvHead } from "#web/tv/tv-head.tsx";
import { TvPartyEnd } from "#web/tv/tv-party-end.tsx";
import { SaltTimer } from "#web/ui/salt-timer.tsx";

import styles from "#web/tv/tv-party.module.css";

// why: the whole room sees this screen, so it never shows the word of the phone it may be running on.
export const TvOutsider = ({ game }: { game: OutsiderView }) => {
  const { people } = useView();
  const { step, options, outsider } = game;
  if (step === "done") {
    const details = [guessText(game), catchersText(game, people)];
    return <TvPartyEnd title={caughtTitle(game, people)} details={details} gains={game.gains} />;
  }
  const clock = partyClock(game);
  return (
    <>
      <TvHead segment="outsider" note={partyNote(game)} clock={clock !== null && <SaltTimer {...clock} />} />
      {(step === "cards" || step === "voting") && <TvGather game={game} isVoting={step === "voting"} />}
      {step === "asking" && (
        <Fit>
          <div className={styles.sizes}>
            <PairCard game={game} me={null} isHost={false} />
          </div>
        </Fit>
      )}
      {step === "guessing" && (
        <Fit>
          <div className={styles.sizes}>
            <CaughtCard game={game} />
          </div>
          <p className={styles.hint}>{`الاختيار عند ${nameOf(people, outsider ?? "")}`}</p>
          <ul className={styles.options} aria-label="الكلمات">
            {options.map(option => (
              <li key={option}>{option}</li>
            ))}
          </ul>
        </Fit>
      )}
    </>
  );
};
