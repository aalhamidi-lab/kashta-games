import { useState, useTransition } from "react";
import { View, type TextInputProps } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { TextInput } from "@/components/ui/text-input";

interface Props extends Pick<
  TextInputProps,
  "autoCapitalize" | "autoComplete" | "maxLength" | "returnKeyType" | "submitBehavior"
> {
  placeholder: string;
  action: string;
  error?: string;
  onSubmit: (text: string) => Promise<boolean>;
}

export function InlineForm({ action, error, placeholder, onSubmit, ...input }: Props) {
  const [text, setText] = useState("");
  const [isSending, startSending] = useTransition();
  const typed = text.trim();

  const submit = () => {
    if (typed === "" || isSending) return;
    startSending(async () => {
      if (await onSubmit(typed)) setText("");
    });
  };

  return (
    <View style={styles.form}>
      <View style={styles.row}>
        <View style={styles.field}>
          <TextInput
            aria-label={placeholder}
            placeholder={placeholder}
            autoCorrect={false}
            value={text}
            onChangeText={setText}
            onSubmitEditing={submit}
            {...input}
          />
        </View>
        <Button variant="secondary" disabled={typed === "" || isSending} onPress={submit}>
          <Button.Text>{action}</Button.Text>
        </Button>
      </View>
      {error === undefined ? null : (
        <Text variant="caption" tone="danger" role="alert">
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create(theme => ({
  form: { gap: theme.space.sm },
  row: { flexDirection: "row", gap: theme.space.sm },
  field: { flex: 1 },
}));
