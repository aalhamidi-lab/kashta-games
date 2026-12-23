import { useSyncExternalStore } from "react";

import { muted, toggleSound } from "#web/sound/cues.ts";
import { Icon } from "#web/ui/icon.tsx";

export const SoundButton = ({ className }: { className?: string | undefined }) => {
  const isMuted = useSyncExternalStore(muted.subscribe, muted.get);
  return (
    <button type="button" className={className} aria-label="الأصوات" aria-pressed={!isMuted} onClick={toggleSound}>
      <Icon name={isMuted ? "muted" : "sound"} />
    </button>
  );
};
