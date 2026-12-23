const GAME_SITE = "https://allamma.pages.dev/";
const CODE = /^[A-Z0-9]{5}$/;
const CODE_IN_LINK = /[?&]G=([A-Z0-9]{5})\b/;

export const roomLink = (code: string) => `${GAME_SITE}?g=${code}`;

export const roomCodeFrom = (typed: string) => {
  const text = typed.trim().toUpperCase();
  return CODE.test(text) ? text : (CODE_IN_LINK.exec(text)?.[1] ?? null);
};
