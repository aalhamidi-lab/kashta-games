import { useValue } from "@legendapp/state/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TextInput } from "@/components/ui/text-input";
import { useHost } from "@/hooks/use-room";
import { DEFAULT_SETTINGS } from "@/modules/content";

const MAX_TITLE_LENGTH = 40;
const MAX_SUB_LENGTH = 60;

export function GameTitleCard() {
  const { state$: host$, actions } = useHost();
  const saved = useValue(() => host$.content.settings.title.get());
  const savedSub = useValue(() => host$.content.settings.sub.get());
  const [title = saved, setTitle] = useState<string | undefined>(undefined);
  const [sub = savedSub, setSub] = useState<string | undefined>(undefined);
  const isChanged = title.trim() !== saved || sub.trim() !== savedSub;

  const save = () => {
    actions.changeSettings({ title: title.trim() || DEFAULT_SETTINGS.title, sub: sub.trim() });
    setTitle(undefined);
    setSub(undefined);
  };

  return (
    <Card>
      <Card.Title>عنوان اللعبة</Card.Title>
      <TextInput
        label="العنوان الرئيسي"
        placeholder={DEFAULT_SETTINGS.title}
        maxLength={MAX_TITLE_LENGTH}
        value={title}
        onChangeText={setTitle}
      />
      <TextInput
        label="العنوان الفرعي"
        placeholder="اختياري، مثلاً: شلة الاستراحة"
        maxLength={MAX_SUB_LENGTH}
        value={sub}
        onChangeText={setSub}
      />
      <Button variant="secondary" disabled={!isChanged} onPress={save}>
        <Button.Text>{isChanged ? "احفظ العنوان" : "العنوان محفوظ ✓"}</Button.Text>
      </Button>
    </Card>
  );
}
