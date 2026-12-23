import { useState, type ChangeEvent } from "react";

import { addImage, removeImage } from "#web/owner/owner-api.ts";
import { shrink } from "#web/owner/shrink.ts";
import type { Change } from "#web/owner/use-owner.ts";
import { say } from "#web/ui/notices.ts";

export const useImages = (change: Change) => {
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

  const addOne = async (file: File) => {
    const small = await shrink(file).catch(() => null);
    if (small === null) say(`ما قدرنا نقرأ الصورة ${file.name}`);
    else await change(() => addImage(small), "");
  };
  // why: one after another, because each answer brings the whole list and the last to arrive must be the newest.
  const addAll = async (files: File[]) => {
    await files.reduce(async (before, file, place) => {
      await before;
      setProgress({ done: place, total: files.length });
      await addOne(file);
    }, Promise.resolve());
    setProgress(null);
  };
  const choose = ({ target }: ChangeEvent<HTMLInputElement>) => {
    const files = [...(target.files ?? [])];
    target.value = "";
    void addAll(files);
  };
  const remove = (id: string) => void change(() => removeImage(id), "انحذفت");
  return { progress, choose, remove };
};
