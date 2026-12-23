import { useTransition } from "react";
import { StyleSheet } from "react-native-unistyles";

import { Outcome } from "@/components/play-screen/outcome";
import { Pressable } from "@/components/ui/pressable";
import { Text } from "@/components/ui/text";
import { useRoom } from "@/hooks/use-room";

export function FinishTalkButton() {
  const { actions } = useRoom();
  const [isSending, startSending] = useTransition();

  return (
    <>
      <Outcome.Next>تكلّم! وإذا خلصت اضغط «انتهيت»</Outcome.Next>
      <Pressable
        variant="primary"
        disabled={isSending}
        onPress={() => {
          startSending(async () => {
            await actions.finishTalk();
          });
        }}
        style={styles.buzzer}
      >
        <Text variant="title" tone="inverted">
          انتهيت
        </Text>
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create(theme => ({
  buzzer: { minHeight: theme.size.buzzer },
}));
