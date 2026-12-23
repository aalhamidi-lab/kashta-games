import { StyleSheet } from "react-native-unistyles";

import { Text, type TextTone, type TextVariant } from "@/components/ui/text";
import { splitMushaf } from "@/utils/split-mushaf";

interface Props {
  text: string;
  isVerse?: boolean;
  variant?: TextVariant;
  tone?: TextTone;
  weight?: "bold";
}

export function MushafText({ text, isVerse, variant = "body", tone, weight }: Props) {
  return (
    <Text variant={variant} tone={tone} weight={weight} style={styles.paragraph}>
      {splitMushaf(text, isVerse).map(run =>
        run.isMushaf ? (
          <Text key={run.start} variant={variant} tone={tone} style={styles.mushaf(variant)}>
            {run.text}
          </Text>
        ) : (
          run.text
        )
      )}
    </Text>
  );
}

const styles = StyleSheet.create(theme => ({
  paragraph: { textAlign: "center" },
  mushaf: (variant: TextVariant) => {
    const fontSize = theme.text[variant].fontSize * theme.mushaf.scale;
    return {
      fontFamily: theme.mushaf.fontFamily,
      fontWeight: theme.mushaf.fontWeight,
      fontSize,
      lineHeight: fontSize * theme.mushaf.leading,
    };
  },
}));
