import { useState, type SyntheticEvent } from "react";

import type { Imported } from "#protocol/owner.ts";
import { counted, type CountedNoun } from "#web/copy/arabic.ts";
import { fetchOverview, importOldSite } from "#web/owner/owner-api.ts";
import type { Change } from "#web/owner/use-owner.ts";

// why: the server takes a limited number of pictures at a time, so it is asked again while more keep coming.
const bringAll = async (pin: string, before = 0): Promise<Imported> => {
  const batch = await importOldSite(pin);
  const images = before + batch.images;
  const isDone = batch.imagesLeft === 0 || batch.images === 0;
  return isDone ? { ...batch, images } : bringAll(pin, images);
};

const CHANGES: CountedNoun = { one: "تعديل واحد", two: "تعديلين", few: "تعديلات", many: "تعديل" };
const PICTURES: CountedNoun = { one: "صورة وحدة", two: "صورتين", few: "صور", many: "صورة" };

const inWords = ({ items, skipped, images, imagesLeft }: Imported) => {
  const moved = [items > 0 && counted(items, CHANGES), images > 0 && counted(images, PICTURES)].filter(Boolean);
  return [
    moved.length === 0 ? "ما لقينا شي جديد ننقله." : `انتقل ${moved.join(" و")}.`,
    skipped.length > 0 && `وما انتقل اللي ناقص فيه شي، ضفه بنفسك: ${skipped.join("، ")}.`,
    imagesLeft > 0 && `وباقي ${counted(imagesLeft, PICTURES)} ما انتقلت، جرّب مرة ثانية.`,
  ]
    .filter(Boolean)
    .join(" ");
};

export const useImport = (change: Change) => {
  const [pin, setPin] = useState("");
  const [isMoving, setIsMoving] = useState(false);
  const [report, setReport] = useState("");

  const bring = async () => {
    setIsMoving(true);
    setReport("");
    await change(async () => {
      setReport(inWords(await bringAll(pin)));
      return fetchOverview();
    }, "");
    setIsMoving(false);
  };
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    void bring();
  };
  return { pin, setPin, isMoving, report, submit };
};
