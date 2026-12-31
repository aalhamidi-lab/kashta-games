import type { Segment } from "#game/index.ts";
import { NewsSheet } from "#web/news/news-sheet.tsx";
import { useWelcomeBack } from "#web/news/use-welcome-back.ts";

// what: whoever played an older release is shown once, without asking, what has come since.
export const WelcomeBack = ({ removed }: { removed: readonly Segment[] }) => {
  const { missed, isOpen, close } = useWelcomeBack(removed);
  return isOpen && <NewsSheet releases={missed} onClose={close} />;
};
