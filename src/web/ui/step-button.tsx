import { Button, type ButtonProps } from "#web/ui/button.tsx";
import { useSettled } from "#web/ui/use-settled.ts";

interface StepButtonProps extends Omit<ButtonProps, "onClick"> {
  meaning: string;
  onPress: () => void;
}

// why: the game turns this button into its next step by itself, and a finger on its way down must not press that.
export const StepButton = ({ meaning, onPress, ...rest }: StepButtonProps) => {
  const isSettled = useSettled(meaning);
  const press = () => {
    if (isSettled) onPress();
  };
  return <Button {...rest} aria-disabled={!isSettled} onClick={press} />;
};
