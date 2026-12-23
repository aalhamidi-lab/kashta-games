import { selectionAsync } from "expo-haptics";
import { useState, useTransition } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { WordTokens } from "@/components/play-screen/word-tokens";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";

interface Props {
  words: string[];
  onSend: (line: string) => Promise<void>;
}

export function LineBuilder({ words, onSend }: Props) {
  const [placed, setPlaced] = useState<number[]>([]);
  const [isSending, startSending] = useTransition();
  const places = [...words.keys()];

  const place = (word: number) => {
    void selectionAsync();
    setPlaced(line => (line.includes(word) ? line : [...line, word]));
  };
  const takeBack = (word: number) => {
    void selectionAsync();
    setPlaced(line => line.filter(other => other !== word));
  };
  const send = () => {
    startSending(() => onSend(placed.map(word => words[word]).join(" ")));
  };

  return (
    <>
      <View style={styles.line}>
        {placed.length === 0 ? (
          <Text variant="caption" tone="muted" style={styles.hint}>
            اضغط الكلمات تحت بالترتيب
          </Text>
        ) : (
          <WordTokens>
            {placed.map(word => (
              <WordTokens.Token
                key={word}
                look="placed"
                onPress={() => {
                  takeBack(word);
                }}
              >
                {words[word] ?? ""}
              </WordTokens.Token>
            ))}
          </WordTokens>
        )}
      </View>
      <WordTokens>
        {places.map(word => (
          <WordTokens.Token
            key={word}
            look={placed.includes(word) ? "used" : "loose"}
            onPress={() => {
              place(word);
            }}
          >
            {words[word] ?? ""}
          </WordTokens.Token>
        ))}
      </WordTokens>
      <Button variant="primary" disabled={placed.length < words.length || isSending} onPress={send}>
        <Button.Text>تأكيد الترتيب</Button.Text>
      </Button>
    </>
  );
}

const styles = StyleSheet.create(theme => ({
  line: {
    minHeight: theme.size.buzzer,
    justifyContent: "center",
    padding: theme.space.sm,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: theme.colors.border,
    borderRadius: theme.radius.lg,
    borderCurve: theme.curve,
  },
  hint: { textAlign: "center" },
}));
