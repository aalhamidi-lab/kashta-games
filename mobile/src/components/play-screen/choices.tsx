import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { Choice, type Verdict } from "@/components/play-screen/choice";

interface Props {
  options: string[];
  answer: string | null;
  mine: number | null;
  hasMissed?: boolean;
  isVerse?: boolean;
  votes?: string[];
  columns: 1 | 2;
  canChoose: boolean;
  onChoose: (i: number) => void;
}

const verdictOf = (option: string, answer: string | null, isMiss: boolean): Verdict => {
  if (option === answer) return "right";
  return answer === null && !isMiss ? "open" : "wrong";
};

export function Choices({
  options,
  answer,
  mine,
  hasMissed = false,
  isVerse,
  votes,
  columns,
  canChoose,
  onChoose,
}: Props) {
  return (
    <View style={styles.choices}>
      {options.map((option, i) => (
        <View key={option} style={styles.cell(columns)}>
          <Choice
            text={option}
            isVerse={isVerse}
            verdict={verdictOf(option, answer, hasMissed && mine === i)}
            isMine={mine === i}
            votes={votes?.[i]}
            disabled={!canChoose}
            onPress={() => {
              onChoose(i);
            }}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create(theme => ({
  choices: { flexDirection: "row", flexWrap: "wrap", gap: theme.space.sm },
  cell: (columns: number) => ({ flexGrow: 1, flexBasis: columns === 1 ? "100%" : "40%" }),
}));
