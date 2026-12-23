import { useState, type SyntheticEvent } from "react";

import { MAX_TITLE, withPatch, type Settings, type SettingsPatch } from "#game/index.ts";
import { settingChips } from "#web/host/setting-chips.ts";
import { Stepper } from "#web/host/stepper.tsx";
import { saveSettings } from "#web/owner/owner-api.ts";
import type { Change } from "#web/owner/use-owner.ts";
import { Button } from "#web/ui/button.tsx";
import { Chips } from "#web/ui/chips.tsx";
import { Field } from "#web/ui/field.tsx";

import styles from "#web/owner/owner.module.css";

interface DefaultsPanelProps {
  settings: Settings;
  categories: string[];
  change: Change;
}

export const DefaultsPanel = ({ settings, categories, change }: DefaultsPanelProps) => {
  const [draft, setDraft] = useState(settings);
  const patch = (part: SettingsPatch) => setDraft(withPatch(draft, part));
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    void change(() => saveSettings(draft), "انحفظ، ويطلع في كل لعبة جديدة");
  };
  return (
    <form className={styles.panel} onSubmit={submit}>
      <p>هذي بداية كل لعبة جديدة، وكل مدير لعبة يقدر يغيّرها في لعبته.</p>
      <Field
        label="عنوان اللعبة"
        value={draft.title}
        required
        maxLength={MAX_TITLE}
        onChange={({ target }) => patch({ title: target.value })}
      />
      <Field
        label="العبارة اللي تحته"
        value={draft.tagline}
        maxLength={MAX_TITLE}
        onChange={({ target }) => patch({ tagline: target.value })}
      />
      <Stepper seats={draft.seats} onChange={seats => patch({ seats })} />
      {settingChips(draft, categories, patch).map(({ label, chips }) => (
        <Chips key={label} label={label} chips={chips} />
      ))}
      <Button
        type="submit"
        tone="chili"
        size="big"
        isWide
        disabled={draft.title.trim() === "" || JSON.stringify(draft) === JSON.stringify(settings)}
      >
        احفظ
      </Button>
    </form>
  );
};
