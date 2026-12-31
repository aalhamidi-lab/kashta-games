import type { Command } from "#game/index.ts";
import { useAct, useView } from "#web/table/use-table.ts";
import { ConfirmButton } from "#web/ui/confirm-button.tsx";

// why: only the one whose turn it is may give it up, on their own phone, and a slip of the finger must not do it.
export const DeclineButton = ({ person, command }: { person: string; command: Command }) => {
  const { me } = useView();
  const act = useAct();
  if (me !== person) return null;
  return (
    <ConfirmButton size="small" question="أكيد؟ يروح دورك" onConfirm={() => void act(command)}>
      ما أبي دوري
    </ConfirmButton>
  );
};
