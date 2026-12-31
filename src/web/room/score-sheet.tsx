import { CutSheet } from "#web/host/cut-sheet.tsx";
import { isBusy } from "#web/host/use-choose-segment.ts";
import { useLeave } from "#web/host/use-leave.ts";
import { shareScores } from "#web/poster/share-scores.ts";
import { Scores } from "#web/room/scores.tsx";
import { useCalling } from "#web/stage/closing/ceremony.ts";
import { useUnveiledPeople } from "#web/stage/party/use-unveiled.ts";
import { useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { Icon } from "#web/ui/icon.tsx";
import { Sheet } from "#web/ui/sheet.tsx";

const CROWN = { type: "segment", segment: "closing" } as const;

export const ScoreSheet = ({ onClose }: { onClose: () => void }) => {
  const { people, settings, isHost, segment, stage } = useView();
  const { leaving, leave, isCut, stay } = useLeave();
  const points = useUnveiledPeople();
  const isCalling = useCalling() !== null;
  const isEmpty = people.every(({ isGone }) => isGone);
  // why: people look at the points when they are about to leave, and that is when the evening should close.
  const canClose = isHost && !isEmpty && segment !== "closing" && !isBusy(stage);
  const closeEvening = () => {
    leave(CROWN);
    if (!isCut(CROWN)) onClose();
  };
  if (leaving !== null) return <CutSheet command={leaving} onStay={stay} onGone={onClose} />;
  return (
    <Sheet title="النقاط" onClose={onClose}>
      {isEmpty ? <p>ما فيه لاعبين لين الحين</p> : <Scores />}
      {!isEmpty && !isCalling && (
        <Button tone="chili" onClick={() => void shareScores(points, settings)}>
          <Icon name="share" />
          شارك النتائج صورة
        </Button>
      )}
      {canClose && (
        <Button tone="sun" onClick={closeEvening}>
          اختم السهرة وتوّج الفايز
        </Button>
      )}
    </Sheet>
  );
};
