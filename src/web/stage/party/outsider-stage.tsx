import type { OutsiderView } from "#game/index.ts";
import { CardsPart } from "#web/stage/party/cards-part.tsx";
import { GuessPart } from "#web/stage/party/guess-part.tsx";
import { PairPart } from "#web/stage/party/pair-part.tsx";
import { partyClock, partyNote } from "#web/stage/party/party-clock.ts";
import { PartyEnd } from "#web/stage/party/party-end.tsx";
import { PartyHead } from "#web/stage/party/party-head.tsx";
import { catchersText, caughtTitle, guessText } from "#web/stage/party/party-words.ts";
import { VotePart } from "#web/stage/party/vote-part.tsx";
import { useView } from "#web/table/use-table.ts";
import { SaltTimer } from "#web/ui/salt-timer.tsx";

import stage from "#web/stage/stage.module.css";

const PARTS = { cards: CardsPart, asking: PairPart, voting: VotePart, guessing: GuessPart };

export const OutsiderStage = ({ game }: { game: OutsiderView }) => {
  const { people } = useView();
  const { step, gains } = game;
  const clock = partyClock(game);
  if (step === "done") {
    const details = [guessText(game), catchersText(game, people)];
    return <PartyEnd segment="outsider" title={caughtTitle(game, people)} details={details} gains={gains} />;
  }
  const Part = PARTS[step];
  return (
    <section className={stage.round}>
      <PartyHead segment="outsider" note={partyNote(game)}>
        {clock !== null && <SaltTimer {...clock} />}
      </PartyHead>
      <Part game={game} />
    </section>
  );
};
