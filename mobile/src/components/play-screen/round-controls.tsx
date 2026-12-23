import { useValue } from "@legendapp/state/react";
import { useTransition } from "react";

import { ButtonRow } from "@/components/play-screen/button-row";
import { useHost, useRoom } from "@/hooks/use-room";
import { isQuestionOpen, PUZZLES_PER_ROUND, roundOnStage, type RoundSegment } from "@/modules/game";
import { arabicCount } from "@/utils/arabic-count";
import { ROUND_ITEM, SEGMENT_NAME } from "@/utils/segment-copy";

interface Props {
  segment: RoundSegment;
}

export function RoundControls({ segment }: Props) {
  const { state$ } = useRoom();
  const { state$: host$, actions } = useHost();
  const [isBusy, startBusy] = useTransition();
  const isActive = useValue(() => roundOnStage(state$.game.get())?.active === true);
  const isOpen = useValue(() => isQuestionOpen(state$.game.get()));
  const count = useValue(() => {
    const { qcount, fcount } = host$.content.settings.get();
    if (segment === "word" || segment === "line") return PUZZLES_PER_ROUND;
    return segment === "fast" ? fcount : qcount;
  });
  const isPoll = segment === "poll";

  if (!isActive) {
    return (
      <ButtonRow>
        <ButtonRow.Item
          variant="primary"
          disabled={isBusy}
          onPress={() => {
            startBusy(actions.startRound);
          }}
        >
          {`ابدأ ${SEGMENT_NAME[segment]} (${arabicCount(count, ROUND_ITEM[segment])})`}
        </ButtonRow.Item>
      </ButtonRow>
    );
  }
  return (
    <ButtonRow>
      {isOpen ? (
        <ButtonRow.Item
          variant="secondary"
          disabled={isBusy}
          onPress={() => {
            startBusy(actions.revealNow);
          }}
        >
          {isPoll ? "اعرض النتيجة" : "اكشف الآن"}
        </ButtonRow.Item>
      ) : null}
      {isPoll && !isOpen ? (
        <ButtonRow.Item variant="primary" onPress={actions.nextPoll}>
          اللي بعده
        </ButtonRow.Item>
      ) : null}
      <ButtonRow.Item onPress={actions.stopRound}>أوقف الفقرة</ButtonRow.Item>
    </ButtonRow>
  );
}
