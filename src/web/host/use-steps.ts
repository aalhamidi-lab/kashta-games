import type { Step } from "#web/host/step.ts";
import { stepsFor } from "#web/host/steps.ts";
import { startOf } from "#web/stage/start-of.ts";
import { useHasPassed } from "#web/table/use-clock.ts";
import { useAct, useView } from "#web/table/use-table.ts";
import { useSinglePress } from "#web/ui/use-single-press.ts";

export const useSteps = () => {
  const act = useAct();
  const view = useView();
  const pressOnce = useSinglePress();
  const isOpen = useHasPassed(view.stage?.kind === "round" ? startOf(view.stage.ask) : 0);
  const { main, others = [], stop } = stepsFor(view, isOpen);
  const bind = ({ label, command, isOff = false, isAsked = false }: Step) => ({
    label,
    meaning: command.type,
    isOff,
    isAsked,
    run: () => pressOnce(() => void act(command)),
  });
  return { main: main && bind(main), others: others.map(bind), stop: stop && bind(stop) };
};
