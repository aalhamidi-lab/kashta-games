import { bundledBank } from "#content/bundled.ts";
import { fromOldSite, type OldSite } from "#content/old-site.ts";
import type { Imported } from "#protocol/owner.ts";
import type { Failure } from "#server/http.ts";
import { oldContent, oldImage } from "#server/old-site.ts";
import type { Site } from "#server/site.ts";

// why: SQLite storage takes at most 2 MB in one row.
export const MAX_IMAGE_BYTES = 1_500_000;

// why: one request on the free plan may read the old database only 50 times, and each picture is one of them.
const IMAGES_AT_ONCE = 40;

const NOTHING: Imported = { isFound: false, items: 0, skipped: [], images: 0, imagesLeft: 0 };

const importedId = (id: string) => `i-old-${id}`;

const importImage = async (site: Site, database: D1Database, id: string) => {
  const bytes = await oldImage(database, id);
  if (bytes === null || bytes.byteLength > MAX_IMAGE_BYTES) return 0;
  site.saveImage(importedId(id), "image/jpeg", bytes);
  return 1;
};

// why: a picture takes many times its size while it is read, so they come one after another.
const importImages = async (site: Site, database: D1Database, ids: string[]) => {
  const have = new Set(site.content().images);
  const missing = ids.filter(id => !have.has(importedId(id)));
  const images = await missing
    .slice(0, IMAGES_AT_ONCE)
    .reduce(async (before, id) => (await before) + (await importImage(site, database, id)), Promise.resolve(0));
  return { images, imagesLeft: missing.length - images };
};

const keep = (site: Site, { edits, removed, settings }: OldSite) => {
  if (edits.length > 0) site.saveItems(edits);
  for (const [deck, ids] of Object.entries(removed)) if (ids.length > 0) site.removeItems(deck, ids);
  site.saveSettings(settings);
};

const bringOver = async (site: Site, database: D1Database): Promise<Imported> => {
  const content = await oldContent(database);
  if (content === null) return NOTHING;
  const old = fromOldSite(content, bundledBank);
  keep(site, old);
  const pictures = await importImages(site, database, old.images);
  return { isFound: true, items: old.edits.length, skipped: old.skipped, ...pictures };
};

// what: brings over whatever the owner added, changed or removed in the old site, pictures included. It only reads there.
export const importOldSite = async (site: Site, database: D1Database | undefined): Promise<Imported | Failure> => {
  if (database === undefined) return "noOldSite";
  try {
    return await bringOver(site, database);
  } catch (error) {
    console.error("the old site could not be read", error);
    return "oldSiteSilent";
  }
};
