import * as v from "valibot";

import { isCode, keyOf, newCode, tidyCode } from "#protocol/codes.ts";
import { CLOSE, CodeChangeSchema, KeyChangeSchema, PROTOCOL } from "#protocol/messages.ts";
import { ReviewSchema } from "#protocol/review.ts";
import { CALLER_HEADER, DEVICE_HEADER } from "#server/doorman.ts";
import { siteOf, type Env } from "#server/env.ts";
import { closedSocket, fail, readJson, reply } from "#server/http.ts";
import { callerOf, deviceOf, isFromHere, knownDevice } from "#server/identity.ts";
import { ownerBank } from "#server/owner-content.ts";
import { ownerRoutes } from "#server/owner-routes.ts";
import { LEADS_TO_HEADER } from "#server/room.ts";

export { Room } from "#server/room.ts";
export { Site } from "#server/site.ts";

const CODE_TRIES = 5;
const YEAR_SECONDS = 31_536_000;

const VisitSchema = v.object({ isPlaying: v.boolean() });

const visit = async (request: Request, env: Env) => {
  const parsed = v.safeParse(VisitSchema, await readJson(request));
  const { id, cookie } = await deviceOf(request);
  return reply(await siteOf(env).visit(id, parsed.success && parsed.output.isPlaying), cookie);
};

const chance = () => (crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) / 2 ** 32;

const openRoom = async (request: Request, env: Env) => {
  const site = siteOf(env);
  const { id, cookie } = await deviceOf(request);
  const isAllowed = (await site.allow("room", id)) && (await site.allow("roomAddress", await callerOf(request)));
  if (!isAllowed) return fail("tooMany");

  const settings = await site.settings();
  for (let tries = 0; tries < CODE_TRIES; tries += 1) {
    const code = newCode(chance);
    // why: two games may not share a code, so a taken one is tried again one at a time.
    // oxlint-disable-next-line eslint/no-await-in-loop
    if (await env.ROOM.getByName(code).open(code, id, settings)) {
      // oxlint-disable-next-line eslint/no-await-in-loop
      await site.count("games");
      return reply({ code }, cookie);
    }
  }
  return fail("unknown");
};

const review = async (request: Request, env: Env) => {
  const parsed = v.safeParse(ReviewSchema, await readJson(request));
  if (!parsed.success) return fail("badRequest");
  const site = siteOf(env);
  const { id, cookie } = await deviceOf(request);
  const isAllowed = (await site.allow("review", id)) && (await site.allow("reviewAddress", await callerOf(request)));
  if (!isAllowed) return fail("tooMany");
  await site.saveReview(parsed.output);
  return reply({ ok: true }, cookie);
};

const joinRoom = async (request: Request, code: string, env: Env) => {
  if (request.headers.get("upgrade") !== "websocket") return fail("badRequest");
  if (new URL(request.url).searchParams.get("protocol") !== String(PROTOCOL)) return closedSocket(CLOSE.oldPage);
  if (!isCode(code)) return closedSocket(CLOSE.noRoom);

  const device = await knownDevice(request);
  if (device === null) return closedSocket(CLOSE.noDevice);
  const headers = new Headers(request.headers);
  headers.set(DEVICE_HEADER, device);
  headers.set(CALLER_HEADER, await callerOf(request));
  const enter = async (key: string) => env.ROOM.getByName(key).fetch(new Request(request.url, { headers }));
  const answer = await enter(keyOf(code));
  const leadsTo = answer.headers.get(LEADS_TO_HEADER);
  return leadsTo === null ? answer : enter(leadsTo);
};

const changeCode = async (request: Request, code: string, env: Env) => {
  const parsed = v.safeParse(CodeChangeSchema, await readJson(request));
  const device = await knownDevice(request);
  if (!parsed.success || device === null || !isCode(code)) return fail("badRequest");
  const chosen = tidyCode(parsed.output.code);
  if (!isCode(chosen)) return fail("badRequest");
  const site = siteOf(env);
  const isAllowed = (await site.allow("code", device)) && (await site.allow("codeAddress", await callerOf(request)));
  if (!isAllowed) return fail("tooMany");

  const first = await env.ROOM.getByName(keyOf(code)).leadsTo();
  if (first === null) return fail("notFound");
  const failure = await env.ROOM.getByName(first).takeCode(chosen, device, parsed.output.isClosingOld);
  return failure === null ? reply({ code: chosen }) : fail(failure);
};

const changeKey = async (request: Request, code: string, env: Env) => {
  const parsed = v.safeParse(KeyChangeSchema, await readJson(request));
  const device = await knownDevice(request);
  if (!parsed.success || device === null || !isCode(code)) return fail("badRequest");
  const first = await env.ROOM.getByName(keyOf(code)).leadsTo();
  const isDone = first !== null && (await env.ROOM.getByName(first).changeKey(parsed.output.key, device));
  return isDone ? reply({ ok: true }) : fail("notFound");
};

const changeRoom = async (request: Request, code: string, part: string, env: Env) => {
  if (part === "code") return changeCode(request, code, env);
  return part === "key" ? changeKey(request, code, env) : fail("notFound");
};

const soloBank = async (env: Env) => {
  const site = siteOf(env);
  const [content, settings] = await Promise.all([site.content(), site.settings()]);
  return reply({ bank: ownerBank(content), settings });
};

const image = async (id: string, env: Env) => {
  const found = await siteOf(env).image(id);
  if (found === null) return fail("notFound");
  const headers = { "content-type": found.type, "cache-control": `public, max-age=${YEAR_SECONDS}, immutable` };
  return new Response(found.bytes, { headers });
};

// why: a page from before a release may ask for a part that is gone, and a browser would keep whatever came in its place.
const nothingHere = ({ url }: Request) =>
  new URL(url).pathname.startsWith("/assets/") ? fail("notFound") : Response.redirect(new URL("/", url).href);

const route = async (request: Request, env: Env): Promise<Response> => {
  const { pathname } = new URL(request.url);
  if (!pathname.startsWith("/api/")) return nothingHere(request);
  const [area = "", ...rest] = pathname.replace(/^\/api\//, "").split("/");
  const [first = "", second = ""] = rest;
  if (area === "owner") return ownerRoutes(request, rest.join("/"), env);

  switch (`${request.method} ${area}/${rest.length}`) {
    case "POST visit/0":
      return visit(request, env);
    case "POST rooms/0":
      return openRoom(request, env);
    case "POST reviews/0":
      return review(request, env);
    case "PUT rooms/2":
      return changeRoom(request, first, second, env);
    case "GET rooms/2":
      return second === "live" ? joinRoom(request, first, env) : fail("notFound");
    case "GET bank/0":
      return soloBank(env);
    case "GET images/1":
      return image(first, env);
    default:
      return fail("notFound");
  }
};

export default {
  async fetch(request, env) {
    if (!isFromHere(request)) return fail("badRequest");
    try {
      return await route(request, env);
    } catch (error) {
      console.error(request.method, new URL(request.url).pathname, error);
      return fail("unknown");
    }
  },
} satisfies ExportedHandler<Env>;
