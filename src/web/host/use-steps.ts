import { stepsFor, type Step } from "#web/host/steps.ts";
import { useHasPassed } from "#web/table/use-clock.ts";
import { useAct, useView } from "#web/table/use-table.ts";
import { useSinglePress } from "#web/ui/use-single-press.ts";

export const useSteps = () => {
  const act = useAct();
  const view = useView();
  const pressOnce = useSinglePress();
  const isOpen = useHasPassed(view.stage?.kind === "round" ? view.stage.ask.opensAt : 0);
  const { main, other, stop } = stepsFor(view, isOpen);
  const bind = (step: Step | null | undefined) =>
    step
      ? {
          label: step.label,
          meaning: step.command.type,
          isOff: step.isOff ?? false,
          run: () => pressOnce(() => void act(step.command)),
        }
      : null;
  return { main: bind(main), other: bind(other), stop: bind(stop) };
};
