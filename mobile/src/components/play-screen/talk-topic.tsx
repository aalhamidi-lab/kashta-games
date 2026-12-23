import { useState } from "react";
import { View } from "react-native";
import TurboImage from "react-native-turbo-image";
import { StyleSheet } from "react-native-unistyles";

import { imageUrl } from "@/api/room";
import { Text } from "@/components/ui/text";
import type { TalkDeck, TalkTurn } from "@/modules/game";

const PICTURE_WIDTH = 640;

const HINT: Record<TalkDeck, string | null> = {
  talk: null,
  story: "احكها لنا بأسلوبك، وقل وش العبرة منها",
  wisdom: "اشرح معناها، وأعطنا مثال من الحياة",
  kind: "قلها من قلب، أو اذكر موقف حلو تذكره له",
};

interface Props {
  turn: TalkTurn;
}

export function TalkTopic({ turn }: Props) {
  const [hasFailed, setHasFailed] = useState(false);
  const hint = HINT[turn.deck];

  if (turn.kind === "img" && !hasFailed) {
    return (
      <TurboImage
        accessible
        accessibilityRole="image"
        accessibilityLabel="صورة للسوالف"
        source={{ uri: imageUrl(turn.ref) }}
        resize={PICTURE_WIDTH}
        cachePolicy="dataCache"
        resizeMode="contain"
        onFailure={() => {
          setHasFailed(true);
        }}
        style={styles.picture}
      />
    );
  }
  return (
    <View style={styles.topic}>
      <Text variant="title" style={styles.words}>
        {turn.kind === "img" ? "ما انفتحت الصورة على هذا الجوال" : turn.text}
      </Text>
      {hint === null ? null : (
        <Text variant="caption" tone="muted" style={styles.words}>
          {hint}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create(theme => ({
  picture: {
    width: "100%",
    height: theme.size.picture,
    borderRadius: theme.radius.md,
    borderCurve: theme.curve,
    backgroundColor: theme.colors.sunken,
  },
  topic: {
    gap: theme.space.sm,
    justifyContent: "center",
    minHeight: theme.size.buzzer,
    padding: theme.space.lg,
    borderRadius: theme.radius.md,
    borderCurve: theme.curve,
    backgroundColor: theme.colors.sunken,
  },
  words: { textAlign: "center" },
}));
