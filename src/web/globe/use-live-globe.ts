import { useEffectEvent, useLayoutEffect, useRef } from "react";

import { watchHands } from "#web/globe/hands.ts";
import { LiveGlobe, type Scene } from "#web/globe/live-globe.ts";
import { pressOn } from "#web/globe/press.ts";
import type { Spot } from "#web/globe/sphere.ts";
import type { World } from "#web/globe/world.ts";

export interface GlobeUse extends Scene {
  lit?: string | null;
  // what: without it the globe can be turned, but not pressed.
  onPick?: ((country: string) => void) | undefined;
  // what: a globe that no finger can reach, so it turns by itself.
  isFar?: boolean;
}

const handsOn = (globe: LiveGlobe, press: (globe: LiveGlobe, spot: Spot) => void) => ({
  hold: () => globe.hold(),
  pull: (by: Spot) => globe.pull(by),
  zoom: (times: number, around: Spot) => globe.zoom(times, around),
  letGo: (speed: Spot) => globe.roll(speed),
  press: (spot: Spot) => press(globe, spot),
});

export const useLiveGlobe = (world: World, { marks, goal, lit = null, onPick, isFar = false }: GlobeUse) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<LiveGlobe | null>(null);

  const press = useEffectEvent((globe: LiveGlobe, spot: Spot) => {
    if (onPick === undefined) return;
    const { country, camera } = pressOn(world, { spot, lit }, globe.sight);
    if (camera !== null) globe.fly(camera);
    if (country !== null && country !== lit) onPick(country);
  });

  useLayoutEffect(() => {
    const { current: canvas } = canvasRef;
    const { current: board } = boardRef;
    if (canvas === null || board === null) return undefined;
    const globe = new LiveGlobe({ canvas, board }, world);
    globeRef.current = globe;
    const letGo = isFar ? null : watchHands(canvas, handsOn(globe, press));
    if (isFar) globe.spin();
    return () => {
      letGo?.();
      globe.close();
      globeRef.current = null;
    };
  }, [world, isFar]);

  useLayoutEffect(() => globeRef.current?.show({ marks, goal }));

  return { canvasRef, boardRef, step: (times: number) => globeRef.current?.step(times) };
};
