import { artImage } from "#web/art/art-image.ts";
import { discFor } from "#web/art/discs.ts";
import { fillDisc, SALT, type Brush, type Point } from "#web/poster/brush.ts";

// why: a face is drawn large once, and then painted in every size that it comes in.
const LARGEST = 260;
const SHARE_OF_DISC = 0.78;

export interface Pictures {
  logo: HTMLImageElement;
  crown: HTMLImageElement;
  mascot: HTMLImageElement;
  faces: ReadonlyMap<number, HTMLImageElement>;
}

export const LOGO = { width: 340, height: 228 };
export const CROWN = { width: 150, height: 110 };
export const MASCOT = { width: 380, height: 396 };

export const loadPictures = async (faces: number[]): Promise<Pictures> => {
  const [logo, crown, mascot, portraits] = await Promise.all([
    artImage("logo", LOGO.width, LOGO.height),
    artImage("crown", CROWN.width, CROWN.height),
    artImage("mascot-cheer", MASCOT.width, MASCOT.height),
    Promise.all(
      [...new Set(faces)].map(async face => [face, await artImage(`character-${face}`, LARGEST, LARGEST)] as const)
    ),
  ]);
  return { logo, crown, mascot, faces: new Map(portraits) };
};

interface Portrait {
  face: number;
  size: number;
  edge: number;
}

export const paintFace = (brush: Brush, { faces }: Pictures, { face, size, edge }: Portrait, [x, y]: Point) => {
  const portrait = faces.get(face);
  fillDisc(brush, [x, y], size / 2, SALT);
  fillDisc(brush, [x, y], size / 2 - edge, discFor(face));
  const drawn = size * SHARE_OF_DISC;
  if (portrait !== undefined) brush.drawImage(portrait, x - drawn / 2, y - drawn / 2, drawn, drawn);
};
