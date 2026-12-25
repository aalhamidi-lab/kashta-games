import type { Page } from "@playwright/test";
import * as v from "valibot";

import { COUNTRIES } from "#content/countries.ts";
import { START } from "#web/globe/live-globe.ts";
import { pickAt } from "#web/globe/pick.ts";
import {
  angleBetween,
  closer,
  placeAt,
  pulledBy,
  spotOf,
  type Camera,
  type Frame,
  type Spot,
} from "#web/globe/sphere.ts";
import { WorldFileSchema } from "#web/globe/world-file.ts";
import raw from "#web/globe/world.json" with { type: "json" };
import { worldFrom } from "#web/globe/world.ts";

import { bank, questionOn } from "./game.ts";

const world = worldFrom(v.parse(WorldFileSchema, raw));

const PULL = 46;
const ARROWS: Record<string, Spot> = {
  ArrowLeft: { x: PULL, y: 0 },
  ArrowRight: { x: -PULL, y: 0 },
  ArrowUp: { x: 0, y: PULL },
  ArrowDown: { x: 0, y: -PULL },
};
const MOST_PRESSES = 40;
const CLOSER = { key: "+", times: 1.5 };

export const globeOn = (page: Page) => page.getByRole("img", { name: "الكرة الأرضية" });

// what: the country that this phone is asked for, with one next door to it that is large enough for a finger.
export const askedOn = async (page: Page) => {
  const asked = await questionOn(page);
  const country = bank.places.find(({ text }) => text === asked)?.country;
  if (country === undefined) throw new Error(`the bank has no country for «${asked}»`);
  const [near] = world.lands
    .filter(({ id }) => COUNTRIES.get(country)?.near.includes(id))
    .sort((one, other) => other.reach - one.reach);
  return { country, near: near?.id ?? "" };
};

const seenFrom = (camera: Camera, country: string, frame: Frame) => {
  const land = world.lands.find(({ id }) => id === country);
  if (land === undefined) throw new Error(`there is no ${country} on the globe`);
  const { x, y } = spotOf(land.middle, camera, frame);
  // why: measured over the ground, because on the screen a country behind the globe looks close when it is far.
  return { spot: { x, y }, away: angleBetween(camera, placeAt(land.middle)) };
};

interface Way {
  camera: Camera;
  keys: string[];
}

// what: the arrows that bring a country before the player, the way that the globe itself answers to them.
const wayTo = (country: string, frame: Frame, { camera, keys }: Way): Way => {
  const steps = Object.entries(ARROWS).map(([key, by]) => {
    const to = pulledBy(camera, by, frame);
    return { key, to, away: seenFrom(to, country, frame).away };
  });
  const [best] = steps.sort((one, other) => one.away - other.away);
  const isThere = best === undefined || best.away >= seenFrom(camera, country, frame).away;
  if (isThere || keys.length === MOST_PRESSES) return { camera, keys };
  return wayTo(country, frame, { camera: best.to, keys: [...keys, best.key] });
};

const pressedFrom = (camera: Camera, country: string, frame: Frame) =>
  pickAt(world, seenFrom(camera, country, frame).spot, { camera, frame });

// why: from afar a finger on Rome means Italy, so for the Vatican the globe has to come closer first.
const closeEnoughTo = (country: string, frame: Frame, { camera, keys }: Way): Way => {
  if (pressedFrom(camera, country, frame) === country) return { camera, keys };
  if (keys.length > MOST_PRESSES) throw new Error(`no finger can press ${country}`);
  return closeEnoughTo(country, frame, { camera: closer(camera, CLOSER.times), keys: [...keys, CLOSER.key] });
};

const pressAll = async (page: Page, [key, ...rest]: string[]): Promise<void> => {
  if (key === undefined) return;
  await globeOn(page).press(key);
  await pressAll(page, rest);
};

export const pointAt = async (page: Page, country: string) => {
  const frame = await globeOn(page).boundingBox();
  if (frame === null) throw new Error("there is no globe to press");
  const { camera, keys } = closeEnoughTo(country, frame, wayTo(country, frame, { camera: START, keys: [] }));
  await pressAll(page, keys);
  await globeOn(page).tap({ position: seenFrom(camera, country, frame).spot });
};

export const answerWith = async (page: Page, country: string) => {
  await pointAt(page, country);
  await page.getByRole("button", { name: "هذي هي" }).click();
};
