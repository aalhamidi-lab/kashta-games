import * as v from "valibot";

import { DECKS, EditSchema } from "#content/edits.ts";
import { ItemIdSchema } from "#content/schema.ts";
import { PLAYABLE, SettingsSchema } from "#game/index.ts";
import { CreditSchema } from "#protocol/messages.ts";
import type { Overview } from "#protocol/owner.ts";
import { siteOf, type Env } from "#server/env.ts";
import { fail, readJson, reply } from "#server/http.ts";
import { callerOf, randomHex } from "#server/identity.ts";
import { ownerBank } from "#server/owner-content.ts";
import { MAX_IMAGE_BYTES } from "#server/owner-import.ts";
import { isOwner, isRightPin, noOwnerCookie, ownerCookie } from "#server/owner-session.ts";

const MOST_ITEMS = 500;
const IMAGE_ID_BYTES = 5;
const IMAGE_TYPES: ReadonlySet<string> = new Set(["image/jpeg", "image/png", "image/webp"]);

const PinSchema = v.object({ pin: v.pipe(v.string(), v.minLength(1), v.maxLength(100)) });
const ItemsSchema = v.object({ edits: v.pipe(v.array(EditSchema), v.minLength(1), v.maxLength(MOST_ITEMS)) });
const RemovalSchema = v.object({
  deck: v.picklist(DECKS),
  ids: v.pipe(v.array(ItemIdSchema), v.minLength(1), v.maxLength(MOST_ITEMS)),
});
const LastLineSchema = v.object({ credit: CreditSchema });
const SegmentSchema = v.object({ segment: v.picklist(PLAYABLE) });
const ReviewsSchema = v.object({ id: v.nullable(v.pipe(v.string(), v.minLength(1), v.maxLength(40))) });

const signIn = async (request: Request, env: Env) => {
  if ((env.ADMIN_PIN ?? "") === "") return fail("noPin");
  const parsed = v.safeParse(PinSchema, await readJson(request));
  if (!parsed.success) return fail("badRequest");

  const site = siteOf(env);
  const caller = await callerOf(request);
  const isAllowed = (await site.allow("pin", caller)) && (await site.allow("pinAnywhere", "everyone"));
  if (!isAllowed) return fail("tooMany");
  if (!(await isRightPin(parsed.output.pin, env))) return fail("wrongPin");

  await site.forgive("pin", caller);
  return reply({ ok: true }, await ownerCookie(request, env));
};

const overview = async (env: Env) => {
  const site = siteOf(env);
  const [content, settings, credit, stats, reviews] = await Promise.all([
    site.content(),
    site.settings(),
    site.credit(),
    site.stats(),
    site.reviewSummary(),
  ]);
  const canImport = env.OLD_DATABASE !== undefined;
  return reply({ bank: ownerBank(content), settings, credit, stats, reviews, canImport } satisfies Overview);
};

const saveItems = async (request: Request, env: Env) => {
  const parsed = v.safeParse(ItemsSchema, await readJson(request));
  if (!parsed.success) return fail("badRequest");
  await siteOf(env).saveItems(parsed.output.edits);
  return overview(env);
};

const removeItems = async (request: Request, env: Env) => {
  const parsed = v.safeParse(RemovalSchema, await readJson(request));
  if (!parsed.success) return fail("badRequest");
  await siteOf(env).removeItems(parsed.output.deck, parsed.output.ids);
  return overview(env);
};

const saveSettings = async (request: Request, env: Env) => {
  const parsed = v.safeParse(SettingsSchema, await readJson(request));
  if (!parsed.success) return fail("badRequest");
  await siteOf(env).saveSettings(parsed.output);
  return overview(env);
};

const saveCredit = async (request: Request, env: Env) => {
  const parsed = v.safeParse(LastLineSchema, await readJson(request));
  if (!parsed.success) return fail("badRequest");
  await siteOf(env).saveCredit(parsed.output.credit);
  return overview(env);
};

const tellRooms = async (env: Env) => {
  const codes = await siteOf(env).openRooms();
  await Promise.allSettled(codes.map(code => env.ROOM.getByName(code).hearOwner()));
};

const removeSegment = async (request: Request, env: Env) => {
  const parsed = v.safeParse(SegmentSchema, await readJson(request));
  if (!parsed.success) return fail("badRequest");
  const isOut = await siteOf(env).removeSegment(parsed.output.segment);
  if (!isOut) return fail("lastSegment");
  await tellRooms(env);
  return overview(env);
};

const bringBack = async (request: Request, env: Env) => {
  const parsed = v.safeParse(SegmentSchema, await readJson(request));
  if (!parsed.success) return fail("badRequest");
  await siteOf(env).bringBack(parsed.output.segment);
  await tellRooms(env);
  return overview(env);
};

const addImage = async (request: Request, env: Env) => {
  const type = request.headers.get("content-type") ?? "";
  if (!IMAGE_TYPES.has(type)) return fail("badRequest");
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_IMAGE_BYTES) return fail("tooLarge");
  await siteOf(env).saveImage(`i-${randomHex(IMAGE_ID_BYTES)}`, type, bytes);
  return overview(env);
};

const removeImage = async (id: string, env: Env) => {
  await siteOf(env).removeImage(id);
  return overview(env);
};

const removeReviews = async (request: Request, env: Env) => {
  const parsed = v.safeParse(ReviewsSchema, await readJson(request));
  if (!parsed.success) return fail("badRequest");
  await siteOf(env).removeReviews(parsed.output.id);
  return overview(env);
};

const importFromOldSite = async (env: Env) => {
  const outcome = await siteOf(env).importOldSite();
  return typeof outcome === "string" ? fail(outcome) : reply(outcome);
};

type Route = (request: Request, env: Env) => Promise<Response>;

const ROUTES: Record<string, Route> = {
  "GET /": (_, env) => overview(env),
  "POST /items": saveItems,
  "DELETE /items": removeItems,
  "PUT /settings": saveSettings,
  "PUT /credit": saveCredit,
  "POST /removed": removeSegment,
  "DELETE /removed": bringBack,
  "POST /images": addImage,
  "DELETE /reviews": removeReviews,
  "POST /import": (_, env) => importFromOldSite(env),
};

export const ownerRoutes = async (request: Request, path: string, env: Env): Promise<Response> => {
  const route = `${request.method} /${path}`;
  if (route === "POST /session") return signIn(request, env);
  if (route === "DELETE /session") return reply({ ok: true }, noOwnerCookie(request));
  if (!(await isOwner(request, env))) return fail((env.ADMIN_PIN ?? "") === "" ? "noPin" : "notOwner");

  const image = /^DELETE \/images\/([\w-]{3,60})$/.exec(route)?.[1];
  if (image !== undefined) return removeImage(image, env);
  return ROUTES[route]?.(request, env) ?? fail("notFound");
};
