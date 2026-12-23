import { useValue } from "@legendapp/state/react";
import { notificationAsync, NotificationFeedbackType, selectionAsync } from "expo-haptics";

import { Choices } from "@/components/play-screen/choices";
import { Countdown } from "@/components/play-screen/countdown";
import { NextUp } from "@/components/play-screen/next-up";
import { Outcome, type NewsItem } from "@/components/play-screen/outcome";
import { PlayersDone } from "@/components/play-screen/players-done";
import { QuestionText } from "@/components/play-screen/question-text";
import { useCanPlay } from "@/hooks/use-can-play";
import { useRoom } from "@/hooks/use-room";
import { useWinner } from "@/hooks/use-winner";
import type { FastQuestion as Question } from "@/modules/game";
import { myMoveOn, type MyPick } from "@/stores/my-moves-store";
import { nobodyText } from "@/utils/segment-copy";

interface Props {
  q: Question;
  isLast: boolean;
}

const newsOf = ({ done }: Question, winner: string | null, mine: MyPick | null, isSolo: boolean): NewsItem | null => {
  if (mine?.won === true) return { tone: "success", text: "🎉 أنت الأسرع! +١٠" };
  if (winner !== null) return { tone: "success", text: `🏆 ${winner} الأسرع (+١٠)` };
  if (done) return { tone: "default", text: nobodyText(isSolo, "ما أحد جاوب صح") };
  return mine?.correct === false ? { tone: "danger", text: "غلط ✗ ما تقدر تجاوب مرة ثانية" } : null;
};

export function FastQuestion({ q, isLast }: Props) {
  const { isSolo, actions } = useRoom();
  const canPlay = useCanPlay(q.end);
  const winner = useWinner(q);
  const mine = useValue(() => myMoveOn("pick", q.rid));

  const pick = async (i: number) => {
    void selectionAsync();
    const isRight = await actions.pick(i);
    if (isRight === null) return;
    void notificationAsync(isRight ? NotificationFeedbackType.Success : NotificationFeedbackType.Error);
  };

  return (
    <>
      {q.done ? null : <Countdown end={q.end} secs={q.secs} />}
      <QuestionText text={q.q} />
      <Choices
        options={q.opts}
        answer={q.a}
        mine={mine?.i ?? null}
        hasMissed={mine?.correct === false}
        columns={2}
        canChoose={canPlay && !q.done && mine === null && winner === null}
        onChoose={i => {
          void pick(i);
        }}
      />
      <Outcome.News item={newsOf(q, winner, mine, isSolo)} />
      {q.done ? (
        <>
          <Outcome.Reference text={q.ref} />
          <NextUp isOver={isLast} />
        </>
      ) : (
        <PlayersDone subject={q.rid} signal="tried" verb="حاول" />
      )}
    </>
  );
}
