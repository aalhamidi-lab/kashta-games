import { Button } from "#web/ui/button.tsx";
import { ConfirmButton } from "#web/ui/confirm-button.tsx";
import { useSettled } from "#web/ui/use-settled.ts";

interface MainStepProps {
  children: string;
  className: string | undefined;
  meaning: string;
  target: string;
  isOff: boolean;
  isAsked: boolean;
  onPress: () => void;
}

export const MainStep = ({ children, className, meaning, target, isOff, isAsked, onPress }: MainStepProps) => {
  // why: it is kept here, because a button that takes the place of another one would not know that it is new.
  const isSettled = useSettled(meaning);
  return isAsked ? (
    <ConfirmButton key={target} tone="sun" className={className} disabled={isOff} question="أكيد؟" onConfirm={onPress}>
      {children}
    </ConfirmButton>
  ) : (
    <Button
      tone="sun"
      className={className}
      disabled={isOff}
      aria-disabled={!isSettled}
      onClick={() => {
        if (isSettled) onPress();
      }}
    >
      {children}
    </Button>
  );
};
