import { useValue } from "@legendapp/state/react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { Chip } from "@/components/ui/chip";
import { Text } from "@/components/ui/text";
import { useHost } from "@/hooks/use-room";
import type { Settings } from "@/modules/content";

interface Props<Field extends keyof Settings> {
  title: string;
  field: Field;
  options: readonly { value: Settings[Field]; label: string }[];
}

export function SettingPicker<Field extends keyof Settings>({ title, field, options }: Props<Field>) {
  const { state$: host$, actions } = useHost();
  const current = useValue(() => host$.content.settings.get()[field]);

  return (
    <View style={styles.setting}>
      <Text variant="label" weight="bold" tone="highlight">
        {title}
      </Text>
      <View style={styles.options}>
        {options.map(({ value, label }) => (
          <Chip
            key={label}
            label={label}
            selected={value === current}
            onPress={() => {
              const change: Partial<Settings> = {};
              change[field] = value;
              actions.changeSettings(change);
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
