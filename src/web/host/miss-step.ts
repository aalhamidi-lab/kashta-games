import type { Step } from "#web/host/step.ts";

export const missStep = (stage: string, person: string): Step => ({
  label: "مو موجود",
  command: { type: "miss", stage, person },
  isAsked: true,
  question: "أكيد؟",
});
