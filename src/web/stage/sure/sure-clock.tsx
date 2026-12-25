import type { SureView } from "#game/index.ts";
import { RoundNote } from "#web/stage/round-note.tsx";
import { SaltTimer } from "#web/ui/salt-timer.tsx";

// what: the clock while people say how sure they are, and the moment before the question is out.
export const SureClock = ({ ask: { step, choosesAt, opensAt } }: { ask: SureView }) =>
  step === "choosing" ? <SaltTimer startsAt={choosesAt} endsAt={opensAt} /> : <RoundNote text="السؤال جاي…" />;
