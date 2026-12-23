import { Image, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { useSite } from "@/api/site";
import { OnlineCount } from "@/components/home-screen/online-count";
import { Text } from "@/components/ui/text";
import { DEFAULT_SETTINGS } from "@/modules/content";
import { device$ } from "@/stores/device-store";

const DUNES = 0.31;
const SIDES = 2;

export function Hero() {
  const { data: site } = useSite(device$.pid.peek());

  return (
    <View style={styles.hero}>
      <Image source={require("@/assets/images/desert-night.png")} style={styles.night} />
      <Image source={require("@/assets/images/mark.png")} style={styles.mark} />
      <Text variant="display" tone="highlight" accessibilityRole="header" style={styles.words}>
        {site?.title ?? DEFAULT_SETTINGS.title}
      </Text>
      <Text weight="bold" style={styles.words}>
        {site?.sub ?? DEFAULT_SETTINGS.sub}
      </Text>
      <OnlineCount />
    </View>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  hero: {
    alignItems: "center",
    gap: theme.space.xs,
    marginTop: -theme.space.md,
    marginHorizontal: -theme.space.lg - Math.max(0, rt.screen.width - theme.size.column) / SIDES,
    paddingTop: rt.insets.top + theme.space.lg,
    paddingBottom: rt.screen.width * DUNES,
    overflow: "hidden",
    backgroundColor: theme.colors.sunken,
  },
  night: {
    position: "absolute",
    bottom: 0,
    start: 0,
    end: 0,
    width: "100%",
    height: undefined,
    aspectRatio: 430 / 400,
  },
  mark: { width: theme.size.mark, height: theme.size.mark },
  words: { textAlign: "center" },
}));
