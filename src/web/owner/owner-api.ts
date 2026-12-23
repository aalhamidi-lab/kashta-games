import * as v from "valibot";

import type { Deck, Edit } from "#content/edits.ts";
import type { Settings } from "#game/index.ts";
import { ImportedSchema, OverviewSchema } from "#protocol/owner.ts";
import { send, sendSlowly, upload } from "#web/api.ts";

const overview = async (answer: Promise<unknown>) => v.parse(OverviewSchema, await answer);

export const fetchOverview = () => overview(send("GET", "owner/"));
export const signIn = (pin: string) => send("POST", "owner/session", { pin });
export const signOut = () => send("DELETE", "owner/session");
export const saveItems = (edits: Edit[]) => overview(send("POST", "owner/items", { edits }));
export const removeItem = (deck: Deck, id: string) => overview(send("DELETE", "owner/items", { deck, ids: [id] }));
export const saveSettings = (settings: Settings) => overview(send("PUT", "owner/settings", settings));
export const addImage = (image: Blob) => overview(upload("owner/images", image));
export const removeImage = (id: string) => overview(send("DELETE", `owner/images/${id}`));
export const importOldSite = async (pin: string) => v.parse(ImportedSchema, await sendSlowly("owner/import", { pin }));
