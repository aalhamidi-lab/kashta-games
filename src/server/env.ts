import type { Room } from "#server/room.ts";
import type { Site } from "#server/site.ts";

export interface Env {
  ROOM: DurableObjectNamespace<Room>;
  SITE: DurableObjectNamespace<Site>;
  ASSETS: Fetcher;
  ADMIN_PIN?: string;
  // why: the old site's database, read once to bring its content over. Without it the owner's page does not offer to.
  OLD_DATABASE?: D1Database;
}

export const siteOf = ({ SITE }: Pick<Env, "SITE">) => SITE.getByName("site");
