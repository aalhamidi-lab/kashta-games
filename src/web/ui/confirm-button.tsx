import type { ComponentProps } from "react";

import { Button } from "#web/ui/button.tsx";
import { useConfirm } from "#web/ui/use-confirm.ts";

interface ConfirmButtonProps extends Omit<ComponentProps<typeof Button>, "onClick"> {
  question: string;
  onConfirm: () => void;
}

// what: asks once more in its own place before doing something that cannot be taken back.
export const ConfirmButton = ({ question, onConfirm, children, tone, ...rest }: ConfirmButtonProps) => {
  const { isAsking, press } = useConfirm(onConfirm);
  return (
    <Button {...rest} tone={isAsking ? "chili" : (tone ?? "mist")} onClick={press}>
      {isAsking ? question : children}
    </Button>
  );
};
