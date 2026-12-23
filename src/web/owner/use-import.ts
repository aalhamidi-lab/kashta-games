import { useState, type SyntheticEvent } from "react";

import type { Imported } from "#protocol/owner.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { fetchOverview, importOldSite } from "#web/owner/owner-api.ts";
import type { Change } from "#web/owner/use-owner.ts";

// why: the server takes a limited number of pictures at a time, so it is asked again while more keep coming.
const bringAll = async (pin: string, before = 0): Promise<Imported> => {
  const batch = await importOldSite(pin);
  const images = before + batch.images;
  const isDone = batch.imagesLeft === 0 || batch.images === 0;
  return isDone ? { ...batch, images } : bringAll(pin, images);
};

const inWords = ({ items, skipped, images, imagesLeft }: Imported) =>
  [
    `انتقل: ${arabicNumber(items)} من تعديلاتك و${arabicNumber(images)} صورة.`,
    skipped.length > 0 && `وما انتقل اللي ناقص فيه شي، ضفه بنفسك: ${skipped.join("، ")}.`,
    imagesLeft > 0 && `وباقي ${arabicNumber(imagesLeft)} صورة ما انتقلت، جرّب مرة ثانية.`,
  ]
    .filter(Boolean)
    .join(" ");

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
