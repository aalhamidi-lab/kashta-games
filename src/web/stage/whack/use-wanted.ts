import { CALL_MS, type WhackView } from "#game/index.ts";
import { useCountPassed } from "#web/table/use-clock.ts";

// why: the call is gone a moment before the first face comes up behind it.
const CALLED_MS = CALL_MS - 250;

// what: whoever is on the sign at this moment, and whether the sign has only just been changed.
export const useWanted = ({ signs, heads, opensAt }: WhackView) => {
  const hung = useCountPassed(signs.map(({ from }) => opensAt + from));
  const called = useCountPassed(signs.map(({ from }) => opensAt + from + CALLED_MS));
  const no = Math.max(0, hung - 1);
  const head = heads[signs[no]?.head ?? 0] ?? { person: null, name: null, face: 0 };
  return { no, head, isNew: hung > called };
};
