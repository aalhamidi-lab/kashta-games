import { useValue } from "@legendapp/state/react";

import { useJoinRoom } from "@/api/room";
import { Card } from "@/components/ui/card";
import { InlineForm } from "@/components/ui/inline-form";
import { Text } from "@/components/ui/text";
import { useRoom } from "@/hooks/use-room";
import { DEFAULT_SETTINGS } from "@/modules/content";
import { device$ } from "@/stores/device-store";
import { arabicCount } from "@/utils/arabic-count";
import { formatError } from "@/utils/format-error";

const MAX_NAME_LENGTH = 30;
const SEAT = { one: "مكان واحد", two: "مكانين", few: "أماكن", many: "مكان" };

export function JoinCard() {
  const { code, host, state$ } = useRoom();
  const hasJoined = useValue(() => state$.me.get() !== null);
  const seatsLeft = useValue(() => {
    const { slots = DEFAULT_SETTINGS.slots, roster } = state$.game.get();
    return Math.max(0, slots - Math.max(roster.length, state$.seatsTaken.get()));
  });
  const { mutateAsync: joinRoom, error } = useJoinRoom();

  const join = async (name: string) => {
    try {
      await joinRoom({ code, pid: device$.pid.peek(), name });
      return true;
    } catch {
      return false;
    }
  };

  if (hasJoined) return null;
  if (seatsLeft === 0) {
    return (
      <Card>
        <Text tone="muted">اكتمل عدد اللاعبين. أنت تتفرج على اللعبة والنتائج تتحدث قدامك أول بأول.</Text>
      </Card>
    );
  }
  return (
    <Card>
      <Card.Title>{host === null ? "سجّل اسمك عشان تلعب" : "تبي تلعب معهم؟ سجّل اسمك"}</Card.Title>
      <InlineForm
        placeholder="اكتب اسمك"
        action="سجّل"
        autoComplete="name"
        maxLength={MAX_NAME_LENGTH}
        returnKeyType="done"
        error={error === null ? undefined : formatError(error)}
        onSubmit={join}
      />
      <Text variant="caption" tone="muted">
        {host === null
          ? `اسمك ينقفل على جوالك، وما يقدر أحد ثاني ياخذه. باقي ${arabicCount(seatsLeft, SEAT)}.`
          : "إذا بتدير اللعبة بس، لا تسجّل. وإذا سجّلت، تجاوب مثل الباقين من نفس الجوال."}
      </Text>
    </Card>
  );
}
