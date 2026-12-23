import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { withUnistyles } from "react-native-unistyles";

import type { TextTone } from "@/components/ui/text";

export type IconName = Extract<SymbolViewProps["name"], object>;

interface Props {
  name: Required<Pick<IconName, "ios" | "android">>;
  tone?: Extract<TextTone, "default" | "highlight" | "inverted" | "muted">;
}

const ThemedSymbol = withUnistyles(SymbolView);

export function Icon({ name, tone = "default" }: Props) {
  return (
    <ThemedSymbol
      name={{ ...name, web: name.android }}
      uniProps={theme => ({
        size: theme.size.icon,
        tintColor: {
          default: theme.colors.text,
          highlight: theme.colors.highlight,
          inverted: theme.colors.textInverted,
          muted: theme.colors.textMuted,
        }[tone],
      })}
    />
  );
}
