import { useValue } from "@legendapp/state/react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { Chip } from "@/components/ui/chip";
import { Text } from "@/components/ui/text";
import { useHost } from "@/hooks/use-room";
import { activeCategories, quizCategories, toggleCategory } from "@/modules/content";

export function CategoryPicker() {
  const { state$: host$, actions } = useHost();
  const questions = useValue(host$.content.bank.questions);
  const chosen = useValue(host$.content.settings.cats);
  const active = new Set(activeCategories(questions, chosen));

  return (
    <View style={styles.setting}>
      <Text variant="label" weight="bold" tone="highlight">
        فئات الأسئلة
      </Text>
      <View style={styles.options}>
        {quizCategories(questions).map(category => (
          <Chip
            key={category}
            label={category}
            selected={active.has(category)}
            onPress={() => {
              actions.changeSettings({ cats: toggleCategory(questions, chosen, category) });
            }}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create(theme => ({
  setting: { gap: theme.space.sm },
  options: { flexDirection: "row", flexWrap: "wrap", gap: theme.space.sm },
}));
