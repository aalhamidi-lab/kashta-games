import type { Env } from "#server/env.ts";
import { cookieOf, digest, setCookie } from "#server/identity.ts";

const WEEK_SECONDS = 7 * 24 * 60 * 60;
const EASTERN_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

const RULES = { path: "/api/owner", maxAge: WEEK_SECONDS, sameSite: "Strict" } as const;

// why: an Arabic keyboard types Arabic digits, and the owner should not have to notice.
export const plainPin = (pin: string) =>
  pin.trim().replaceAll(/[٠-٩۰-۹]/g, digit => {
    const place = EASTERN_DIGITS.indexOf(digit);
    return String(place === -1 ? PERSIAN_DIGITS.indexOf(digit) : place);
  });

const bytes = (text: string) => new TextEncoder().encode(text);

const isSame = (a: string, b: string) => a.length === b.length && crypto.subtle.timingSafeEqual(bytes(a), bytes(b));

export const isRightPin = async (pin: string, { ADMIN_PIN = "" }: Env) =>
  isSame(await digest(plainPin(pin)), await digest(plainPin(ADMIN_PIN)));

// why: signing with the PIN itself means changing it signs every old phone out.
const signature = async (expires: string, { ADMIN_PIN = "" }: Env) => {
  const key = await crypto.subtle.importKey(
    "raw",
    bytes(`owner:${ADMIN_PIN}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signed = await crypto.subtle.sign("HMAC", key, bytes(expires));
  return Array.from(new Uint8Array(signed), byte => byte.toString(16).padStart(2, "0")).join("");
};

export const ownerCookie = async (request: Request, env: Env) => {
  const expires = String(Date.now() + WEEK_SECONDS * 1000);
  return setCookie(request, "owner", `${expires}.${await signature(expires, env)}`, RULES);
};

export const noOwnerCookie = (request: Request) => setCookie(request, "owner", "", { ...RULES, maxAge: 0 });

export const isOwner = async (request: Request, env: Env) => {
  const [expires = "", signed = ""] = (cookieOf(request, "owner") ?? "").split(".");
  if ((env.ADMIN_PIN ?? "") === "" || !(Number(expires) > Date.now())) return false;
  return isSame(signed, await signature(expires, env));
};
