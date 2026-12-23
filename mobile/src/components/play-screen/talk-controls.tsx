import { useValue } from "@legendapp/state/react";

import { ButtonRow } from "@/components/play-screen/button-row";
import { useHost, useRoom } from "@/hooks/use-room";
import { turnOnStage } from "@/modules/game";

export function TalkControls() {
  const { state$ } = useRoom();
  const { actions } = useHost();
  const phase = useValue(() => turnOnStage(state$.game.get())?.phase ?? null);

  if (phase === "talk") {
    return (
      <ButtonRow>
        <ButtonRow.Item variant="secondary" onPress={actions.stopTalk}>
          انتهى الكلام
        </ButtonRow.Item>
      </ButtonRow>
    );
  }
  if (phase === "ready") {
    return (
      <>
        <ButtonRow>
          <ButtonRow.Item variant="primary" onPress={actions.startTalk}>
            ابدأ
          </ButtonRow.Item>
        </ButtonRow>
        <ButtonRow>
          <ButtonRow.Item onPress={actions.changeTopic}>غيّر الموضوع</ButtonRow.Item>
          <ButtonRow.Item onPress={actions.drawTurn}>اسحب للي بعده</ButtonRow.Item>
        </ButtonRow>
      </>
    );
  }
  return (
    <ButtonRow>
      <ButtonRow.Item variant="primary" onPress={actions.drawTurn}>
        اسحب للي بعده
      </ButtonRow.Item>
    </ButtonRow>
  );
}
