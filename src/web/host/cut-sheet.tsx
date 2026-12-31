import type { Command } from "#game/index.ts";
import { isLapOn } from "#web/copy/laps.ts";
import { LapCard } from "#web/host/lap-card.tsx";
import { lapsCutBy } from "#web/host/laps-cut.ts";
import { useAct, useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { Sheet } from "#web/ui/sheet.tsx";

import styles from "#web/host/lap-card.module.css";

const CUT = {
  title: "اللفّة ما كملت",
  note: "إذا وقّفتوها، نقاط اللي أخذوا دورهم تنحفظ، وما تنحسب لين تكمّلون اللفّة.",
  go: "وقّفها",
};
const CROWNING = {
  title: "قبل التتويج",
  note: "فيه نقاط ما تنحسب لأحد إلا إذا أخذ الكل دوره.",
  go: "توّجوا بدونها",
};
const DONE = { title: "كملت اللفّة", note: "ما بقى أحد ما أخذ دوره، وثبتت النقاط للكل.", go: "تمام" };

interface CutSheetProps {
  command: Command;
  onStay: () => void;
  // what: what to close once the host has gone on, in either way.
  onGone: () => void;
}

export const CutSheet = ({ command, onStay, onGone }: CutSheetProps) => {
  const view = useView();
  const act = useAct();
  const laps = lapsCutBy(view, command);
  const words = command.type === "segment" && command.segment === "closing" ? CROWNING : CUT;
  const { title, note, go } = laps.length === 0 ? DONE : words;
  const goOn = (next: Command) => {
    void act(next);
    onGone();
  };
  return (
    <Sheet title={title} onClose={onStay}>
      <p className={styles.note}>{note}</p>
      {laps.map(lap => (
        <LapCard
          key={lap.segment}
          lap={lap}
          onResume={() => (isLapOn(view, lap) ? onGone() : goOn({ type: "resume", segment: lap.segment }))}
        />
      ))}
      <Button tone={laps.length === 0 ? "sun" : "mist"} onClick={() => goOn(command)}>
        {go}
      </Button>
    </Sheet>
  );
};
