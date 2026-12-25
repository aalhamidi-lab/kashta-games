import { cameraForAgain, cameraForPick } from "#web/globe/flight.ts";
import type { Sight } from "#web/globe/halo.ts";
import { pickAt } from "#web/globe/pick.ts";
import { placeUnder, type Camera, type Spot } from "#web/globe/sphere.ts";
import type { World } from "#web/globe/world.ts";

interface Press {
  spot: Spot;
  lit: string | null;
}

interface Pressed {
  country: string | null;
  // what: where the globe goes so that the finger can do better, or null when it may stay.
  camera: Camera | null;
}

export const pressOn = (world: World, { spot, lit }: Press, sight: Sight): Pressed => {
  const country = pickAt(world, spot, sight);
  const land = world.lands.find(({ id }) => id === country);
  if (land === undefined) return { country: null, camera: null };

  const under = placeUnder(spot, sight.camera, sight.frame);
  const isAgain = country === lit && under !== null;
  return {
    country,
    camera: isAgain ? cameraForAgain(under, sight.camera) : cameraForPick(land, sight.camera, sight.frame),
  };
};
