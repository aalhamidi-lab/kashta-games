import { LINK_TEXT } from "#web/copy/messages.ts";
import type { Problem } from "#web/table/table.ts";
import { Message } from "#web/ui/message.tsx";

export const LinkProblem = ({ link }: { link: Problem }) => {
  const { title, text, canRetry } = LINK_TEXT[link];
  return <Message title={title} text={text} canRetry={canRetry} />;
};
