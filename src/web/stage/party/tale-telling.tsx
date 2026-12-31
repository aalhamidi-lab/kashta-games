import type { TaleView } from "#game/index.ts";
import { TaleWho } from "#web/stage/party/tale-who.tsx";
import { kindOf } from "#web/stage/party/tale-words.ts";
import { useTale } from "#web/stage/party/use-tale.ts";
import { useIsOnePhone } from "#web/table/use-is-one-phone.ts";
import { Button } from "#web/ui/button.tsx";

export const TaleTelling = ({ tale }: { tale: TaleView }) => {
  const { end } = useTale(tale);
  // why: a phone that lies between everyone must not say what was chosen on it.
  const isOnePhone = useIsOnePhone();
  const isReminded = tale.mine !== null && !isOnePhone;
  const own = tale.mine === null ? "" : `اخترت: ${kindOf(tale.mine)}. لا تبيّن لهم`;
  const heard = tale.isTelling ? "إذا خلصت السالفة، اضغطوا «خلصت»" : "اسمعوا زين، بعدها تصوّتون";
  return (
    <>
      <TaleWho tale={tale} hint={isReminded ? own : heard} />
      {tale.isTelling && (
        <Button tone="ink" size="big" isWide onClick={end}>
          خلصت
        </Button>
      )}
    </>
  );
};
