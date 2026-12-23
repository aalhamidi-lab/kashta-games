import { useValue } from "@legendapp/state/react";
import { router } from "expo-router";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { Chip } from "@/components/ui/chip";
import { Text } from "@/components/ui/text";
import { hostedRooms$ } from "@/stores/hosted-rooms-store";

const SHOWN = 4;

export function RecentRooms() {
  const rooms = useValue(hostedRooms$.rooms);

  if (rooms.length === 0) return null;
  return (
    <View style={styles.recent}>
      <Text variant="label" weight="bold" tone="highlight">
        ألعاب أنت مديرها
      </Text>
      <View style={styles.rooms}>
        {rooms.slice(0, SHOWN).map(({ code }) => (
          <Chip
            key={code}
            label={code}
            onPress={() => {
              router.push({ pathname: "/room/[code]", params: { code } });
            }}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create(theme => ({
  recent: { gap: theme.space.sm },
  rooms: { flexDirection: "row", flexWrap: "wrap", gap: theme.space.sm },
}));
