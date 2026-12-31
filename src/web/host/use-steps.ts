import type { Command } from "#game/index.ts";
import type { Step } from "#web/host/step.ts";
import { stepsFor } from "#web/host/steps.ts";
import { startOf } from "#web/stage/start-of.ts";
import { useHasPassed } from "#web/table/use-clock.ts";
import { useView } from "#web/table/use-table.ts";
import { useSinglePress } from "#web/ui/use-single-press.ts";

// what: the steps the host sees on the bar, where each does its command by way of `act`.
export const useSteps = (act: (command: Command) => void) => {
  const view = useView();
  const pressOnce = useSinglePress();
  const isOpen = useHasPassed(view.stage?.kind === "round" ? startOf(view.stage.ask) : 0);
  const { main, others = [], stop } = stepsFor(view, isOpen);
  const bind = ({ label, command, isOff = false, isAsked = false, question = "أكيد؟" }: Step) => ({
    label,
    meaning: command.type,
    isOff,
    isAsked,
    question,
    command,
    // why: a question asked about one person must be gone when the button is about somebody else.
    target: JSON.stringify(command),
    run: () => pressOnce(() => act(command)),
  });
  return { main: main && bind(main), others: others.map(bind), stop: stop && bind(stop) };
};
