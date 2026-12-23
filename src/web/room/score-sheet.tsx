import { shareScores } from "#web/room/score-picture.ts";
import { Scores } from "#web/room/scores.tsx";
import { useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { Icon } from "#web/ui/icon.tsx";
import { Sheet } from "#web/ui/sheet.tsx";

export const ScoreSheet = ({ onClose }: { onClose: () => void }) => {
  const { people, settings } = useView();
  const isEmpty = people.every(({ isGone }) => isGone);
  return (
    <Sheet title="النقاط" onClose={onClose}>
      {isEmpty ? <p>ما فيه لاعبين لين الحين</p> : <Scores />}
      {!isEmpty && (
        <Button tone="chili" onClick={() => void shareScores(people, settings.title)}>
          <Icon name="share" />
          شارك النتائج صورة
        </Button>
      )}
    </Sheet>
  );
};
