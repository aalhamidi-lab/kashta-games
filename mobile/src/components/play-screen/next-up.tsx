import { Leader } from "@/components/play-screen/leader";
import { Outcome } from "@/components/play-screen/outcome";

interface Props {
  isOver: boolean;
}

export function NextUp({ isOver }: Props) {
  if (!isOver) return <Outcome.Next>اللي بعده بعد شوي...</Outcome.Next>;

  return (
    <>
      <Outcome.Next>انتهت الفقرة 🎉</Outcome.Next>
      <Leader />
    </>
  );
}
