import { useState, type SyntheticEvent } from "react";

import { useAct, useView } from "#web/table/use-table.ts";
import { say } from "#web/ui/notices.ts";

export const useTitles = () => {
  const act = useAct();
  const { settings } = useView();
  const [title, setTitle] = useState(settings.title);
  const [tagline, setTagline] = useState(settings.tagline);

  const saveBoth = async () => {
    const refusal = await act({ type: "settings", patch: { title: title.trim(), tagline: tagline.trim() } });
    if (refusal === null) say("انحفظ", "done");
  };
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    void saveBoth();
  };
  const isSame = title.trim() === settings.title && tagline.trim() === settings.tagline;
  return { title, tagline, setTitle, setTagline, submit, isSame };
};
