import { ConfirmButton } from "#web/ui/confirm-button.tsx";
import { StepButton } from "#web/ui/step-button.tsx";

interface MainStepProps {
  children: string;
  className: string | undefined;
  meaning: string;
  isOff: boolean;
  isAsked: boolean;
  onPress: () => void;
}

export const MainStep = ({ children, className, meaning, isOff, isAsked, onPress }: MainStepProps) =>
  isAsked ? (
    <ConfirmButton tone="sun" className={className} disabled={isOff} question="أكيد؟" onConfirm={onPress}>
      {children}
    </ConfirmButton>
  ) : (
    <StepButton tone="sun" className={className} disabled={isOff} meaning={meaning} onPress={onPress}>
      {children}
    </StepButton>
  );
