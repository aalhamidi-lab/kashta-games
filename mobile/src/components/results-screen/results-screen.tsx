import { shareAsync } from "expo-sharing";
import { useRef, useState, useTransition, type ComponentRef } from "react";
import type { View } from "react-native";
import { captureRef } from "react-native-view-shot";

import { ResultsPoster } from "@/components/results-screen/results-poster";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { Text } from "@/components/ui/text";

export function ResultsScreen() {
  const poster = useRef<ComponentRef<typeof View>>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [isSharing, startSharing] = useTransition();

  const share = async () => {
    try {
      setHasFailed(false);
      const picture = await captureRef(poster, { format: "png", fileName: "milh-allamma-results" });
      await shareAsync(picture, { mimeType: "image/png", UTI: "public.png", dialogTitle: "نتائج ملح اللمّة" });
    } catch {
      setHasFailed(true);
    }
  };

  return (
    <Screen>
      <Screen.Scroll>
        <ResultsPoster ref={poster} />
        {hasFailed ? (
          <Text tone="danger" accessibilityLiveRegion="polite">
            ما قدرنا نجهّز الصورة. جرّب مرة ثانية، أو صوّر الشاشة.
          </Text>
        ) : null}
        <Button
          variant="primary"
          disabled={isSharing}
          onPress={() => {
            startSharing(share);
          }}
        >
          <Button.Text>احفظها أو أرسلها</Button.Text>
        </Button>
      </Screen.Scroll>
    </Screen>
  );
}
