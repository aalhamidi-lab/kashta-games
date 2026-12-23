import { StyleSheet } from "react-native-unistyles";

import { Icon, type IconName } from "@/components/ui/icon";
import { Pressable } from "@/components/ui/pressable";
import { Text } from "@/components/ui/text";
import type { Segment } from "@/modules/game";
import { SEGMENT_NAME } from "@/utils/segment-copy";

const ICON: Record<Segment, Required<Pick<IconName, "ios" | "android">>> = {
  talk: { ios: "bubble.left.and.bubble.right.fill", android: "forum" },
  quiz: { ios: "questionmark.circle.fill", android: "quiz" },
  fast: { ios: "bolt.fill", android: "bolt" },
  word: { ios: "puzzlepiece.fill", android: "extension" },
  line: { ios: "scroll.fill", android: "history_edu" },
  verse: { ios: "book.fill", android: "menu_book" },
  story: { ios: "text.book.closed.fill", android: "auto_stories" },
  poll: { ios: "arrow.triangle.branch", android: "alt_route" },
  kind: { ios: "heart.fill", android: "favorite" },
  wisdom: { ios: "lightbulb.fill", android: "lightbulb" },
  idle: { ios: "cup.and.saucer.fill", android: "local_cafe" },
};

interface Props {
  segment: Segment;
  isChosen: boolean;
  onPress: () => void;
}

export function SegmentTile({ segment, isChosen, onPress }: Props) {
  return (
    <Pressable
      variant={isChosen ? "primary" : "surface"}
      aria-selected={isChosen}
      onPress={onPress}
      style={styles.tile}
    >
      <Icon name={ICON[segment]} tone={isChosen ? "inverted" : "highlight"} />
      <Text variant="caption" weight="bold" tone={isChosen ? "inverted" : "default"} style={styles.name}>
        {SEGMENT_NAME[segment]}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create(theme => ({
  tile: { flexGrow: 1, flexBasis: "30%", gap: theme.space.xs, paddingHorizontal: theme.space.xs },
  name: { textAlign: "center" },
}));
