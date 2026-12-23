import { useValue } from "@legendapp/state/react";

import { Pill } from "@/components/ui/pill";
import { useRoom } from "@/hooks/use-room";

export function RoleBadge() {
  const { host, isSolo, state$ } = useRoom();
  const isWeak = useValue(() => state$.link.get() === "weak");
  const me = useValue(state$.me);

  if (isWeak) return <Pill tone="danger" label="الاتصال ضعيف" />;
  if (isSolo) return null;
  if (me !== null) return <Pill tone="success" label={host === null ? me : `${me} · المدير`} />;
  return host === null ? <Pill tone="muted" label="مشاهد" /> : <Pill label="مدير اللعبة" />;
}
