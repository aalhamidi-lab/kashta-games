import { useValue } from "@legendapp/state/react";
import { selectionAsync } from "expo-haptics";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { Outcome } from "@/components/play-screen/outcome";
import { PlayersDone } from "@/components/play-screen/players-done";
import { RatingKey } from "@/components/play-screen/rating-key";
import { useRoom } from "@/hooks/use-room";
import type { TalkTurn } from "@/modules/game";
import { myMoveOn } from "@/stores/my-moves-store";
import { arabicNumber } from "@/utils/arabic-number";

const ROWS = [
  [1, 2, 3, 4, 5],
  [6, 7, 8, 9, 10],
];

interface Props {
  turn: TalkTurn;
}

export function RatingPad({ turn }: Props) {
  const { isSolo, state$, actions } = useRoom();
  const canRate = useValue(() => isSolo || state$.me.get() !== null);
  const mine = useValue(() => myMoveOn("rating", turn.tid)?.value ?? null);
  const invitation = isSolo ? "كم تعطونه من ١٠؟" : "قيّم من ١٠";

  if (!canRate) return <PlayersDone subject={turn.tid} signal="rated" verb="وقت التقييم، قيّم" />;
  return (
    <>
      <Outcome.Next>{mine === null ? invitation : `قيّمت ${arabicNumber(mine)}، وتقدر تغيّره`}</Outcome.Next>
      <View style={styles.pad}>
        {ROWS.map(row => (
          <View key={row[0]} style={styles.row}>
            {row.map(value => (
              <RatingKey
                key={value}
                value={value}
                isChosen={mine === value}
                onPress={() => {
                  void selectionAsync();
                  void actions.rate(value);
                }}
              />
            ))}
          </View>
        ))}
      </View>
      <PlayersDone subject={turn.tid} signal="rated" verb="قيّم" />
    </>
  );
}

const styles = StyleSheet.create(theme => ({
  pad: { gap: theme.space.sm },
  row: { flexDirection: "row", gap: theme.space.sm },
}));
