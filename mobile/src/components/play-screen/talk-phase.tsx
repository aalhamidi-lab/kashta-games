import { useValue } from "@legendapp/state/react";

import { Countdown } from "@/components/play-screen/countdown";
import { FinishTalkButton } from "@/components/play-screen/finish-talk-button";
import { Outcome, type NewsItem } from "@/components/play-screen/outcome";
import { RatingPad } from "@/components/play-screen/rating-pad";
import { useRoom } from "@/hooks/use-room";
import type { TalkTurn } from "@/modules/game";
import { arabicNumber } from "@/utils/arabic-number";

interface Props {
  turn: TalkTurn;
}

const resultOf = ({ deck, name, n = 0, avg = 0 }: TalkTurn): NewsItem => {
  if (deck === "kind") return { tone: "success", text: "جزاك الله خير 🌷" };
  if (n === 0) return { tone: "default", text: "ما أحد قيّم" };
  return { tone: "success", text: `متوسط التقييم ${arabicNumber(avg)} من ١٠، وانضافت لنقاط ${name}` };
};

export function TalkPhase({ turn }: Props) {
  const { host, state$ } = useRoom();
  const isMine = useValue(() => state$.me.get() === turn.name);

  if (turn.phase === "ready") {
    return <Outcome.Next>{host === null ? "جاهز، ننتظر المدير يبدأ" : "إذا جهز، اضغط «ابدأ» تحت"}</Outcome.Next>;
  }
  if (turn.phase === "talk") {
    return (
      <>
        <Countdown end={turn.end ?? 0} secs={turn.dur} />
        {isMine ? <FinishTalkButton /> : <Outcome.Next>يتكلم الحين</Outcome.Next>}
      </>
    );
  }
  if (turn.phase === "rate") {
    return (
      <>
        <Countdown tone="highlight" end={turn.rateEnd ?? 0} secs={turn.rtime} />
        {isMine ? <Outcome.Next>الشباب يقيّمونك...</Outcome.Next> : <RatingPad turn={turn} />}
      </>
    );
  }
  return <Outcome.News item={resultOf(turn)} />;
}
