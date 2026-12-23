import { useValue } from "@legendapp/state/react";

import { NextUp } from "@/components/play-screen/next-up";
import { Outcome, type NewsItem } from "@/components/play-screen/outcome";
import { PlayersDone } from "@/components/play-screen/players-done";
import { useRoom } from "@/hooks/use-room";
import { answersToClose, type Game } from "@/modules/game";
import { myMoveOn, type MyAnswer } from "@/stores/my-moves-store";
import { nobodyText } from "@/utils/segment-copy";

type Round = NonNullable<Game["quiz"]>;
type Question = NonNullable<Round["q"]>;

interface Props {
  round: Round;
  q: Question;
}

const resultOf = (q: Question, isSolo: boolean): NewsItem => {
  if (q.poll) return { tone: "success", text: isSolo ? "تناقشوا 👀" : "هذي آراءكم، تناقشوا 👀" };
  if (q.win.length === 0) return { tone: "default", text: nobodyText(isSolo, "ما أحد جاوب صح") };
  return { tone: "success", text: `جاوبوا صح (+١٠): ${q.win.join("، ")}` };
};

const receiptOf = (mine: MyAnswer | null, isPoll: boolean): NewsItem | null => {
  if (mine === null) return null;
  if (mine.isLate) return { tone: "danger", text: "اتقفل السؤال قبل جوابك، المرة الجاية أسرع 😅" };
  return { tone: "success", text: isPoll ? "وصل صوتك" : "وصل جوابك" };
};

export function QuizNews({ round, q }: Props) {
  const { isSolo, state$ } = useRoom();
  const isPoll = q.poll === true;
  const mine = useValue(() => myMoveOn("answer", q.qid));
  const closesAt = useValue(() => {
    const game = state$.game.get();
    const count = answersToClose(game, isPoll);
    return count < game.devs ? count : undefined;
  });
  const isWaitingForHost = isPoll && round.active;

  if (!q.rev) {
    return (
      <>
        <Outcome.News item={receiptOf(mine, isPoll)} />
        <PlayersDone subject={q.qid} signal="answered" verb="جاوب" closesAt={closesAt} />
      </>
    );
  }
  return (
    <>
      <Outcome.News item={resultOf(q, isSolo)} />
      {q.poll ? null : <Outcome.Reference text={q.ref} />}
      {isWaitingForHost ? null : <NextUp isOver={!round.active} />}
    </>
  );
}
