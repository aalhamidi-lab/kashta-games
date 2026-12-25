import type { TurnView } from "#game/index.ts";
import { useAct, useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { StepButton } from "#web/ui/step-button.tsx";

const STEP = {
  ready: { label: "ابدأ الكلام", type: "begin" },
  talking: { label: "انتهيت", type: "finish" },
  rating: null,
  done: null,
} as const;

// what: the speaker starts and ends their own turn. The host has the same buttons in the dock.
export const SpeakerControls = ({ turn }: { turn: TurnView }) => {
  const { me, isHost } = useView();
  const act = useAct();
  const step = STEP[turn.phase];
  if (me !== turn.speaker || isHost || step === null) return null;
  const canChange = turn.deck === "hello" && turn.phase === "ready" && !turn.isChanged;
  return (
    <>
      {canChange && (
        <Button isWide onClick={() => void act({ type: "changeTopic", turn: turn.id })}>
          غيّر البطاقة
        </Button>
      )}
      <StepButton
        tone="ink"
        size="big"
        isWide
        meaning={step.type}
        onPress={() => void act({ type: step.type, turn: turn.id })}
      >
        {step.label}
      </StepButton>
    </>
  );
};
