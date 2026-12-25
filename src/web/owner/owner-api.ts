import * as v from "valibot";

import type { Deck, Edit } from "#content/edits.ts";
import type { Segment, Settings } from "#game/index.ts";
import { ImportedSchema, OverviewSchema } from "#protocol/owner.ts";
import { send, sendSlowly, upload } from "#web/api.ts";
import { hearCredit } from "#web/credit.ts";

const overview = async (answer: Promise<unknown>) => {
  const all = v.parse(OverviewSchema, await answer);
  hearCredit(all.credit);
  return all;
};

export const fetchOverview = () => overview(send("GET", "owner/"));
export const signIn = (pin: string) => send("POST", "owner/session", { pin });
export const signOut = () => send("DELETE", "owner/session");
export const saveItems = (edits: Edit[]) => overview(send("POST", "owner/items", { edits }));
export const removeItem = (deck: Deck, id: string) => overview(send("DELETE", "owner/items", { deck, ids: [id] }));
export const saveSettings = (settings: Settings) => overview(send("PUT", "owner/settings", settings));
export const saveCredit = (credit: string) => overview(send("PUT", "owner/credit", { credit }));
export const removeSegment = (segment: Segment) => overview(send("POST", "owner/removed", { segment }));
export const bringBack = (segment: Segment) => overview(send("DELETE", "owner/removed", { segment }));
export const removeReviews = (id: string | null) => overview(send("DELETE", "owner/reviews", { id }));
export const addImage = (image: Blob) => overview(upload("owner/images", image));
export const removeImage = (id: string) => overview(send("DELETE", `owner/images/${id}`));
export const importOldSite = async () => v.parse(ImportedSchema, await sendSlowly("POST", "owner/import"));
