import { useValue } from "@legendapp/state/react";

import { Card } from "@/components/ui/card";
import { Stepper } from "@/components/ui/stepper";
import { Text } from "@/components/ui/text";
import { useHost } from "@/hooks/use-room";
import { arabicNumber } from "@/utils/arabic-number";

const FEWEST_SEATS = 3;
const MOST_SEATS = 20;

export function SeatsCard() {
  const { state$: host$, actions } = useHost();
  const slots = useValue(host$.content.settings.slots);
  const taken = useValue(() => host$.seats.length);

  return (
    <Card>
      <Card.Title>عدد اللاعبين</Card.Title>
      <Text variant="caption" tone="muted">
        كم لاعب يقدر يسجّل في هذي اللعبة. الباقين يدخلون مشاهدين.
      </Text>
      <Stepper
        value={slots}
        min={FEWEST_SEATS}
        max={MOST_SEATS}
        lessLabel="نقّص عدد اللاعبين"
        moreLabel="زوّد عدد اللاعبين"
        onChange={next => {
          actions.changeSettings({ slots: next });
        }}
      />
      <Text variant="caption" tone="muted">
        {`سجّل ${arabicNumber(taken)} من ${arabicNumber(slots)}`}
      </Text>
    </Card>
  );
}
