import { usePresence } from "@/api/site";
import { Pill } from "@/components/ui/pill";
import { device$ } from "@/stores/device-store";
import { arabicNumber } from "@/utils/arabic-number";

export function OnlineCount() {
  const { data: presence, isError } = usePresence(device$.pid.peek());

  if (presence === undefined || isError) return null;
  return <Pill tone="success" label={`متصلين الآن: ${arabicNumber(presence.online)}`} />;
}
