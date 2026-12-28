import type { OutsiderView } from "#game/index.ts";
import { PairCard } from "#web/stage/party/pair-card.tsx";
import { Peek } from "#web/stage/party/peek.tsx";
import { useAct, useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { useSinglePress } from "#web/ui/use-single-press.ts";

export const PairPart = ({ game }: { game: OutsiderView }) => {
  const { me, isHost } = useView();
  const act = useAct();
  const pressOnce = useSinglePress();
  const { id, turn, pair } = game;
  const isMine = turn !== null && (turn.from === me || turn.to === me);
  return (
    <>
      <PairCard game={game} me={me} isHost={isHost} />
      {isMine && !isHost && (
        <Button
          tone="ink"
          size="big"
          isWide
          onClick={() => pressOnce(() => void act({ type: "nextPair", game: id, pair }))}
        >
          خلّصنا، اللي بعدنا
        </Button>
      )}
      <Peek game={game} />
    </>
  );
};
