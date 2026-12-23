import { useValue } from "@legendapp/state/react";
import { notificationAsync, NotificationFeedbackType } from "expo-haptics";
import { useState } from "react";

import { Burst } from "@/components/play-screen/burst";
import { Countdown } from "@/components/play-screen/countdown";
import { LetterTiles } from "@/components/play-screen/letter-tiles";
import { Outcome, type NewsItem } from "@/components/play-screen/outcome";
import { QuestionText } from "@/components/play-screen/question-text";
import { WordWorth } from "@/components/play-screen/word-worth";
import { InlineForm } from "@/components/ui/inline-form";
import { useCanPlay } from "@/hooks/use-can-play";
import { useRoom } from "@/hooks/use-room";
import { useWinner } from "@/hooks/use-winner";
import type { WordPuzzle } from "@/modules/game";
import { myMoveOn, type MyGuess } from "@/stores/my-moves-store";
import { arabicCount } from "@/utils/arabic-count";
import { arabicNumber } from "@/utils/arabic-number";
import { nobodyText } from "@/utils/segment-copy";

const MAX_GUESS_LENGTH = 40;
const TRY = { one: "محاولة وحدة", two: "محاولتين", few: "محاولات", many: "محاولة" };

interface Props {
  q: WordPuzzle;
}

const missOf = ({ left }: MyGuess): NewsItem => ({
  tone: "danger",
  text: left === 0 ? "خلصت محاولاتك، تابع معهم" : `غلط ✗ باقي لك ${arabicCount(left, TRY)}`,
});

const newsOf = (
  { done, a = "", pts = 0 }: WordPuzzle,
  winner: string | null,
  mine: MyGuess | null,
  isSolo: boolean
): NewsItem | null => {
  const points = done ? ` (+${arabicNumber(pts)})` : "";
  if (winner !== null) return { tone: "success", text: `🏆 ${winner} عرفها${points}` };
  if (done) return { tone: "default", text: nobodyText(isSolo, `ما أحد عرفها، الكلمة: ${a}`) };
  return mine === null || mine.correct ? null : missOf(mine);
};

export function WordPuzzleBoard({ q }: Props) {
  const { isSolo, actions } = useRoom();
  const canPlay = useCanPlay(q.end);
  const winner = useWinner(q);
  const mine = useValue(() => myMoveOn("guess", q.rid));
  const [isCheering, setIsCheering] = useState(false);
  const canGuess = canPlay && !q.done && winner === null && mine?.left !== 0;

  const guess = async (text: string) => {
    const isRight = await actions.guess(text);
    if (isRight === null) return false;
    void notificationAsync(isRight ? NotificationFeedbackType.Success : NotificationFeedbackType.Error);
    if (isRight) setIsCheering(true);
    return true;
  };

  return (
    <>
      {q.done ? null : <Countdown end={q.end} secs={q.secs} />}
      <QuestionText text={`💡 ${q.hint}`} />
      <LetterTiles shape={q.shape} letters={q.show} isSolved={q.done} />
      {q.done || isSolo ? null : <WordWorth q={q} />}
      {canGuess ? (
        <InlineForm
          placeholder="اكتب الكلمة"
          action="خمّن"
          maxLength={MAX_GUESS_LENGTH}
          returnKeyType="send"
          submitBehavior="submit"
          onSubmit={guess}
        />
      ) : null}
      <Outcome.News item={newsOf(q, winner, mine, isSolo)} />
      {isCheering ? <Burst /> : null}
    </>
  );
}
