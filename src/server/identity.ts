const YEAR_SECONDS = 400 * 24 * 60 * 60;
const TOKEN_BYTES = 24;
const ID_LENGTH = 24;

const hex = (bytes: ArrayBuffer | Uint8Array) =>
  Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");

export const randomHex = (length: number) => hex(crypto.getRandomValues(new Uint8Array(length)));

export const digest = async (text: string) =>
  hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));

export const cookieOf = (request: Request, name: string) => {
  const cookies = (request.headers.get("cookie") ?? "").split(/;\s*/);
  const found = cookies.find(cookie => cookie.startsWith(`${name}=`));
  return found?.slice(name.length + 1) ?? null;
};

export interface CookieRules {
  path: string;
  maxAge: number;
  sameSite: "Lax" | "Strict";
}

export const setCookie = (request: Request, name: string, value: string, { path, maxAge, sameSite }: CookieRules) => {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${name}=${value}; Path=${path}; Max-Age=${maxAge}; HttpOnly; SameSite=${sameSite}${secure}`;
};

const isToken = (token: string | null): token is string => token !== null && /^[\da-f]{48}$/.test(token);

export interface Device {
  id: string;
  cookie: string | null;
}

// why: the phone's secret stays in a cookie that page code cannot read, and the game only ever sees its digest.
export const knownDevice = async (request: Request): Promise<string | null> => {
  const token = cookieOf(request, "device");
  return isToken(token) ? (await digest(token)).slice(0, ID_LENGTH) : null;
};

export const deviceOf = async (request: Request): Promise<Device> => {
  const known = await knownDevice(request);
  if (known !== null) return { id: known, cookie: null };

  const token = randomHex(TOKEN_BYTES);
  const cookie = setCookie(request, "device", token, { path: "/api", maxAge: YEAR_SECONDS, sameSite: "Lax" });
  return { id: (await digest(token)).slice(0, ID_LENGTH), cookie };
};

export const callerOf = async (request: Request) => {
  const address = request.headers.get("cf-connecting-ip") ?? "unknown";
  return (await digest(`address:${address}`)).slice(0, ID_LENGTH);
};

// why: another website must not be able to act with a visitor's cookies.
export const isFromHere = (request: Request) => {
  const origin = request.headers.get("origin");
  return origin === null || origin === new URL(request.url).origin;
};
