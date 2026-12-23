import { useStart } from "#web/home/use-start.ts";
import { Button } from "#web/ui/button.tsx";

export const StartButton = () => {
  const { start, isStarting } = useStart();
  return (
    <Button tone="chili" size="big" isWide disabled={isStarting} onClick={() => void start()}>
      {isStarting ? "نجهّز اللعبة…" : "ابدأ لعبة جديدة"}
    </Button>
  );
};
