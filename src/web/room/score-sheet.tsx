import { isBusy } from "#web/host/use-choose-segment.ts";
import { shareScores } from "#web/poster/share-scores.ts";
import { Scores } from "#web/room/scores.tsx";
import { useAct, useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { Icon } from "#web/ui/icon.tsx";
import { Sheet } from "#web/ui/sheet.tsx";

export const ScoreSheet = ({ onClose }: { onClose: () => void }) => {
  const { people, settings, isHost, segment, stage } = useView();
  const act = useAct();
  const isEmpty = people.every(({ isGone }) => isGone);
  // why: people look at the points when they are about to leave, and that is when the evening should close.
  const canClose = isHost && !isEmpty && segment !== "closing" && !isBusy(stage);
  const closeEvening = () => {
    void act({ type: "segment", segment: "closing" });
    onClose();
  };
  return (
    <Sheet title="النقاط" onClose={onClose}>
      {isEmpty ? <p>ما فيه لاعبين لين الحين</p> : <Scores />}
      {!isEmpty && (
        <Button tone="chili" onClick={() => void shareScores(people, settings.title)}>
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
