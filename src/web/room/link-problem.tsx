import { LINK_TEXT } from "#web/copy/messages.ts";
import { LockedDoor } from "#web/room/locked-door.tsx";
import { asksForKey } from "#web/room/use-locked-door.ts";
import type { Problem } from "#web/table/table.ts";
import { Message } from "#web/ui/message.tsx";

interface LinkProblemProps {
  link: Problem;
  enter: (key: string) => void;
}

export const LinkProblem = ({ link, enter }: LinkProblemProps) => {
  const { title, text, canRetry } = LINK_TEXT[link];
  return (
    <Message title={title} text={text} canRetry={canRetry}>
      {asksForKey(link) && <LockedDoor enter={enter} />}
    </Message>
  );
};
