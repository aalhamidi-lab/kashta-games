import { useState } from "react";

import type { Imported } from "#protocol/owner.ts";
import { importReport } from "#web/owner/import-report.ts";
import { fetchOverview, importOldSite } from "#web/owner/owner-api.ts";
import type { Change } from "#web/owner/use-owner.ts";

// why: the server takes a limited number of pictures at a time, so it is asked again while more keep coming.
const bringAll = async (before = 0): Promise<Imported> => {
  const batch = await importOldSite();
  const images = before + batch.images;
  const isDone = batch.imagesLeft === 0 || batch.images === 0;
  return isDone ? { ...batch, images } : bringAll(images);
};

export const useImport = (change: Change) => {
  const [isMoving, setIsMoving] = useState(false);
  const [report, setReport] = useState("");

  const bring = async () => {
    setIsMoving(true);
    setReport("");
    await change(async () => {
      setReport(importReport(await bringAll()));
      return fetchOverview();
    }, "");
    setIsMoving(false);
  };
  return { isMoving, report, start: () => void bring() };
};
