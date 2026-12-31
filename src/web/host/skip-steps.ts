import type { Step } from "#web/host/step.ts";

interface Called {
  stage: string;
  person: string;
  mayMiss: boolean;
  isLast: boolean;
}

// why: a finger that keeps putting people off must not land on what leaves them out, so nothing changes its place here.
export const skipSteps = (change: Step, { stage, person, mayMiss, isLast }: Called): Step[] => {
  if (!mayMiss) return isLast ? [] : [change];
  const miss: Step = {
    label: "مو موجود",
    command: { type: "miss", stage, person },
    isAsked: true,
    question: "أكيد؟",
  };
  return [miss, { ...change, isOff: isLast }];
};
