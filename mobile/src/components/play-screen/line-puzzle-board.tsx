import { useValue } from "@legendapp/state/react";
import { notificationAsync, NotificationFeedbackType } from "expo-haptics";
import { useState } from "react";

import { Burst } from "@/components/play-screen/burst";
import { Countdown } from "@/components/play-screen/countdown";
import { LineBuilder } from "@/components/play-screen/line-builder";
import { Outcome, type NewsItem } from "@/components/play-screen/outcome";
import { PlayersDone } from "@/components/play-screen/players-done";
import { PoemLine } from "@/components/play-screen/poem-line";
import { StillWords } from "@/components/play-screen/still-words";
import { useCanPlay } from "@/hooks/use-can-play";
import { useRoom } from "@/hooks/use-room";
import { useWinner } from "@/hooks/use-winner";
import type { LinePuzzle } from "@/modules/game";
import { myMoveOn, type MyGuess } from "@/stores/my-moves-store";
import { nobodyText } from "@/utils/segment-copy";

interface Props {
  q: LinePuzzle;
}

const endingOf = ({ right = [] }: LinePuzzle, isSolo: boolean): NewsItem => {
  const [first, ...later] = right;
  if (first === undefined) return { tone: "default", text: nobodyText(isSolo, "ما أحد رتّبه صح") };

  const others = later.length > 0 ? `، وصح بعده: ${later.join("، ")} (+٥)` : "";
  return { tone: "success", text: `🏆 ${first} الأول (+١٠)${others}` };
};

const newsOf = (winner: string | null, mine: MyGuess | null): NewsItem | null => {
  if (mine?.correct === false) return { tone: "danger", text: "غلط ✗ تابع معهم" };
  if (mine !== null) return { tone: "success", text: mine.won ? "🎉 أنت الأول! +١٠" : "صح! ✓ +٥" };
  return winner === null ? null : { tone: "success", text: `🏆 ${winner} رتّبه أول` };
};

export function LinePuzzleBoard({ q }: Props) {
  const { isSolo, actions } = useRoom();
  const canPlay = useCanPlay(q.end);
  const winner = useWinner(q);
  const mine = useValue(() => myMoveOn("guess", q.rid));
  const [isCheering, setIsCheering] = useState(false);

  const send = async (line: string) => {
    const isRight = await actions.guess(line);
    if (isRight === null) return;
    void notificationAsync(isRight ? NotificationFeedbackType.Success : NotificationFeedbackType.Error);
    if (isRight) setIsCheering(true);
  };

  if (q.done) {
    return (
      <>
        <PoemLine verse={q.a ?? ""} poet={q.poet} />
        <Outcome.News item={endingOf(q, isSolo)} />
      </>
    );
  }
  return (
    <>
      <Countdown end={q.end} secs={q.secs} />
      {canPlay && mine === null ? (
        <LineBuilder words={q.toks} onSend={send} />
      ) : (
        <StillWords words={mine === null ? q.toks : mine.text.split(" ")} />
      )}
      <Outcome.News item={newsOf(winner, mine)} />
      <PlayersDone subject={q.rid} signal="tried" verb="خلّص" />
      {isCheering ? <Burst /> : null}
    </>
  );
}
