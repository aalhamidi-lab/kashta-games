import type { PersonView } from "#game/index.ts";
import type { Named } from "#web/poster/paint-head.ts";
import { paintScores } from "#web/poster/paint-scores.ts";
import { siteName, wasCancelled } from "#web/room/share.ts";
import { say } from "#web/ui/notices.ts";

const asFile = (canvas: HTMLCanvasElement) =>
  new Promise<File | null>(done => {
    canvas.toBlob(blob => done(blob && new File([blob], "milh-allamma.png", { type: blob.type })), "image/png");
  });

const download = (file: File) => {
  const address = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = address;
  link.download = file.name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(address), 10_000);
};

const pictureOf = async (people: PersonView[], named: Named) => {
  try {
    const canvas = await paintScores({ people, named, address: siteName(), now: Date.now() });
    return canvas && (await asFile(canvas));
  } catch {
    return null;
  }
};

export const shareScores = async (people: PersonView[], named: Named) => {
  const file = await pictureOf(people, named);
  if (file === null) {
    say("ما قدرنا نرسم الصورة");
    return;
  }
  const canShare = typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });
  if (!canShare) {
    download(file);
    return;
  }
  try {
    await navigator.share({ files: [file], title: named.title });
  } catch (error) {
    if (!wasCancelled(error)) download(file);
  }
};
