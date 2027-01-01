import type { SketchView } from "#game/index.ts";
import { PaidList } from "#web/stage/party/paid-list.tsx";
import { partyClock, partyNote } from "#web/stage/party/party-clock.ts";
import { nameOf, wonTitle } from "#web/stage/party/party-words.ts";
import { Paper } from "#web/stage/sketch/paper.tsx";
import { SketchTries } from "#web/stage/sketch/sketch-tries.tsx";
import { shownText, sketchPaid } from "#web/stage/sketch/sketch-words.ts";
import { useView } from "#web/table/use-table.ts";
import { Fit } from "#web/tv/fit.tsx";
import { TvFaces } from "#web/tv/tv-faces.tsx";
import { TvHead } from "#web/tv/tv-head.tsx";
import { TvPartyEnd } from "#web/tv/tv-party-end.tsx";
import { TvTurn } from "#web/tv/tv-turn-card.tsx";
import { SaltTimer } from "#web/ui/salt-timer.tsx";

import styles from "#web/tv/tv-craft.module.css";

const titleOf = ({ step, word, isNaming }: SketchView) => {
  if (step === "shown") return word;
  return isNaming ? "مين عرفها أول؟" : "وش الرسمة؟";
};

// why: whoever guesses sees this screen too, so the word shows on it only at the end.
export const TvSketch = ({ sketch }: { sketch: SketchView }) => {
  const { people } = useView();
  const { step, artist, paper, tries, found, gains } = sketch;
  if (step === "over") return <TvPartyEnd title={wonTitle(sketch, people)} details={[]} gains={gains} />;
  const clock = partyClock(sketch);
  const name = nameOf(people, artist);
  const guessers = people.filter(({ id, isGone }) => !isGone && id !== artist);
  return (
    <>
      <TvHead segment="sketch" note={partyNote(sketch)} clock={clock !== null && <SaltTimer {...clock} />} />
      <Fit>
        {step === "ready" ? (
          <TvTurn person={artist} title={`الرسم عند ${name}`} hint="بدون حروف ولا أرقام" />
        ) : (
          <div className={styles.drawing}>
            <div className={styles.paper}>
              <Paper paper={paper} label={`رسمة ${name}`} />
            </div>
            <div className={styles.beside}>
              <h2 className={styles.big}>{titleOf(sketch)}</h2>
              <p className={styles.hint}>{step === "shown" ? shownText(sketch, null) : `الرسم عند ${name}`}</p>
              {step === "drawing" && <SketchTries tries={tries} />}
              {step === "shown" && <PaidList paid={sketchPaid(sketch)} />}
            </div>
          </div>
        )}
      </Fit>
      {step === "drawing" && (
        <TvFaces
          label="اللي عرفوها"
          people={guessers.map(({ id, name: who, face }) => ({ id, name: who, face, isDone: found.includes(id) }))}
        />
      )}
    </>
  );
};
