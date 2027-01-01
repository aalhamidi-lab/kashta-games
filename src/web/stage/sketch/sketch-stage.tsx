import type { SketchView } from "#game/index.ts";
import { partyClock, partyNote } from "#web/stage/party/party-clock.ts";
import { PartyEnd } from "#web/stage/party/party-end.tsx";
import { PartyHead } from "#web/stage/party/party-head.tsx";
import { wonTitle } from "#web/stage/party/party-words.ts";
import { SketchPart } from "#web/stage/sketch/sketch-part.tsx";
import { useView } from "#web/table/use-table.ts";
import { SaltTimer } from "#web/ui/salt-timer.tsx";

import stage from "#web/stage/stage.module.css";

export const SketchStage = ({ sketch }: { sketch: SketchView }) => {
  const { people } = useView();
  const clock = partyClock(sketch);
  if (sketch.step === "over") {
    return <PartyEnd segment="sketch" title={wonTitle(sketch, people)} details={[]} gains={sketch.gains} />;
  }
  return (
    <section className={stage.round}>
      <PartyHead segment="sketch" note={partyNote(sketch)} isBrief>
        {clock !== null && <SaltTimer {...clock} />}
      </PartyHead>
      <SketchPart sketch={sketch} />
    </section>
  );
};
