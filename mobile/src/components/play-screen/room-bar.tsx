import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { RoleBadge } from "@/components/play-screen/role-badge";
import { Text } from "@/components/ui/text";
import { useRoom } from "@/hooks/use-room";

export function RoomBar() {
  const { code, isSolo } = useRoom();

  return (
    <View style={styles.bar}>
      {isSolo ? (
        <Text variant="label" tone="muted">
          اللعب من جوال واحد
        </Text>
      ) : (
        <View accessible style={styles.code}>
          <Text variant="label" tone="muted">
            رمز اللعبة
          </Text>
          <Text variant="heading" tone="highlight" selectable style={styles.letters}>
            {code}
          </Text>
        </View>
      )}
      <RoleBadge />
    </View>
  );
}

const styles = StyleSheet.create(theme => ({
  bar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: theme.space.sm },
  code: { flexDirection: "row", alignItems: "center", gap: theme.space.sm },
  letters: { letterSpacing: 3, writingDirection: "ltr" },
}));
