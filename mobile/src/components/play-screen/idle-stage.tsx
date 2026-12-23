import { useValue } from "@legendapp/state/react";
import { StyleSheet } from "react-native-unistyles";

import { Text } from "@/components/ui/text";
import { useRoom } from "@/hooks/use-room";

export function IdleStage() {
  const { host, state$ } = useRoom();
  const me = useValue(state$.me);
  const forPlayers = me === null ? "انتظروا المدير يبدأ الفقرة." : `حيّاك يا ${me}! انتظر المدير يبدأ الفقرة.`;

  return (
    <>
      <Text variant="title" tone="highlight" style={styles.words}>
        حيّاكم الله
      </Text>
      <Text tone="muted" style={styles.words}>
        {host === null ? forPlayers : "اختر الفقرة من تحت وابدأ."}
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  words: { textAlign: "center" },
});
