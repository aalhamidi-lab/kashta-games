import { setStringAsync } from "expo-clipboard";
import { useState } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { ShareRoomButton } from "@/components/room/share-room-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { useRoom } from "@/hooks/use-room";
import { roomLink } from "@/utils/room-link";

export function ShareCard() {
  const { code } = useRoom();
  const [isCopied, setIsCopied] = useState(false);

  const copy = async () => {
    await setStringAsync(roomLink(code));
    setIsCopied(true);
  };

  return (
    <Card>
      <Card.Title>لعبتك</Card.Title>
      <Text variant="display" tone="highlight" selectable aria-label={`رمز اللعبة ${code}`} style={styles.code}>
        {code}
      </Text>
      <Text variant="caption" tone="muted">
        أرسل الرابط لربعك، يفتحونه ويسجّلون أسماءهم. أنت مدير اللعبة من هذا الجوال بس.
      </Text>
      <View style={styles.actions}>
        <ShareRoomButton variant="primary" />
        <Button
          onPress={() => {
            void copy();
          }}
        >
          <Button.Text>{isCopied ? "انسخ الرابط ✓" : "انسخ الرابط"}</Button.Text>
        </Button>
      </View>
      <Text variant="caption" tone="muted" selectable style={styles.link}>
        {roomLink(code)}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create(theme => ({
  code: { textAlign: "center", letterSpacing: 6, writingDirection: "ltr" },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: theme.space.sm },
  link: { textAlign: "center", writingDirection: "ltr" },
}));
