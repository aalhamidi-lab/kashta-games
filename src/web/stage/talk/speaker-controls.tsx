import type { TurnView } from "#game/index.ts";
import { useAct, useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";

// what: the speaker starts and ends their own turn. The host has the same buttons in the dock.
export const SpeakerControls = ({ turn }: { turn: TurnView }) => {
  const { me, isHost } = useView();
  const act = useAct();
  const { id, phase, speaker } = turn;
  if (me !== speaker || isHost) return null;

  if (phase === "ready") {
    return (
      <Button tone="ink" size="big" isWide onClick={() => void act({ type: "begin", turn: id })}>
        ابدأ الكلام
      </Button>
    );
  }
  return phase === "talking" ? (
    <Button tone="ink" size="big" isWide onClick={() => void act({ type: "finish", turn: id })}>
      انتهيت
    </Button>
  ) : null;
};
