import { useValue } from "@legendapp/state/react";
import { selectionAsync } from "expo-haptics";

import { Choices } from "@/components/play-screen/choices";
import { Countdown } from "@/components/play-screen/countdown";
import { QuestionText } from "@/components/play-screen/question-text";
import { QuizNews } from "@/components/play-screen/quiz-news";
import { StageHeader } from "@/components/play-screen/stage-header";
import { useCanPlay } from "@/hooks/use-can-play";
import { useRoom } from "@/hooks/use-room";
import { VERSE_CATEGORY } from "@/modules/content";
import type { Game } from "@/modules/game";
import { myMoveOn } from "@/stores/my-moves-store";
import { arabicCount } from "@/utils/arabic-count";
import { arabicNumber } from "@/utils/arabic-number";

type Round = NonNullable<Game["quiz"]>;

const VOTE = { one: "صوت واحد", two: "صوتين", few: "أصوات", many: "صوت" };

interface Props {
  round: Round;
  q: NonNullable<Round["q"]>;
}

const votesIn = (counts: number[]) => {
  const total = counts.reduce((sum, count) => sum + count, 0);
  return counts.map(count => {
    if (count === 0) return "ما أحد";
    return `${arabicCount(count, VOTE)}، ${arabicNumber(Math.round((count / total) * 100))}٪`;
  });
};

export function QuizQuestion({ round, q }: Props) {
  const { isSolo, actions } = useRoom();
  const canPlay = useCanPlay(q.end);
  const mine = useValue(() => myMoveOn("answer", q.qid)?.i ?? null);
  const noun = round.kind === "poll" ? "موقف" : "سؤال";
  const counts = q.poll && !isSolo ? q.counts : null;

  const answer = (i: number) => {
    void selectionAsync();
    void actions.answer(i);
  };

  return (
    <>
      <StageHeader label={q.c} progress={`${noun} ${arabicNumber(round.n)} من ${arabicNumber(round.total)}`} />
      {q.rev ? null : <Countdown end={q.end} secs={q.secs} />}
      <QuestionText text={q.q} />
      <Choices
        options={q.opts}
        answer={q.poll ? null : q.a}
        mine={mine}
        isVerse={q.c === VERSE_CATEGORY}
        votes={counts === null ? undefined : votesIn(counts)}
        columns={1}
        canChoose={canPlay && !q.rev && mine === null}
        onChoose={answer}
      />
      <QuizNews round={round} q={q} />
    </>
  );
}
