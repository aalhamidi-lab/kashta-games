import { useValue } from "@legendapp/state/react";
import { selectionAsync } from "expo-haptics";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { SegmentTile } from "@/components/play-screen/segment-tile";
import { Card } from "@/components/ui/card";
import { GuideNote } from "@/components/ui/guide-note";
import { useHost, useRoom } from "@/hooks/use-room";
import { HOST_GUIDE, SEGMENTS, SOLO_GUIDE } from "@/utils/segment-copy";

export function SegmentPicker() {
  const { isSolo, state$ } = useRoom();
  const { actions } = useHost();
  const current = useValue(state$.game.mode);

  return (
    <Card>
      <Card.Title>اختر الفقرة</Card.Title>
      <View style={styles.tiles}>
        {SEGMENTS.map(segment => (
          <SegmentTile
            key={segment}
            segment={segment}
            isChosen={segment === current}
            onPress={() => {
              void selectionAsync();
              actions.selectSegment(segment);
            }}
          />
        ))}
      </View>
      <GuideNote title="كيف تديرها؟">{(isSolo ? SOLO_GUIDE : HOST_GUIDE)[current]}</GuideNote>
    </Card>
  );
}

const styles = StyleSheet.create(theme => ({
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: theme.space.sm },
}));
