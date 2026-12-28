import type { TabooView } from "#game/index.ts";
import { useTaboo } from "#web/stage/party/use-taboo.ts";
import { Button } from "#web/ui/button.tsx";

// what: the judge heard too late that the last word was given away with a forbidden one.
export const TakeBack = ({ taboo }: { taboo: TabooView }) => {
  const { lastGot, ban } = useTaboo(taboo);
  return !taboo.isJudging || lastGot === null ? null : (
    <Button tone="plain" onClick={() => ban(lastGot.card)}>
      {`ألغِ «${lastGot.word}»، انقالت ممنوعة`}
    </Button>
  );
};
