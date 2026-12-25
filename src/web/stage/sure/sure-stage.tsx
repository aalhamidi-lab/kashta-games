import type { SureView } from "#game/index.ts";
import { ChoiceStage } from "#web/stage/choice/choice-stage.tsx";
import { SureChoice } from "#web/stage/sure/sure-choice.tsx";
import { SureGroups } from "#web/stage/sure/sure-groups.tsx";
import { SureTopic } from "#web/stage/sure/sure-topic.tsx";

// what: first only what the question is about and how sure everyone is, and then the question itself.
export const SureStage = ({ ask }: { ask: SureView }) => {
  if (ask.step === "out") return <ChoiceStage ask={ask} />;
  // why: when it is one person's turn there is nobody to compare with, so their own choice stays in sight.
  const isShared = ask.step === "chosen" && ask.player === null;
  return (
    <>
      <SureTopic category={ask.category} />
      {isShared ? <SureGroups ask={ask} /> : <SureChoice ask={ask} />}
    </>
  );
};
