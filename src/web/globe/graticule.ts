import { vectorAt } from "#web/globe/sphere.ts";

const STEP = 30;
const FINE = 5;
const TOP = 60;

const line = (count: number, placeAt: (step: number) => { lon: number; lat: number }) => {
  const vectors = new Float32Array((count + 1) * 3);
  for (let step = 0; step <= count; step += 1) vectors.set(vectorAt(placeAt(step)), step * 3);
  return vectors;
};

// why: over an empty ocean nothing else shows that the globe is turning.
export const graticule = () => {
  const meridians = Array.from({ length: 360 / STEP }, (_, no) =>
    line(180 / FINE, step => ({ lon: no * STEP, lat: step * FINE - 90 }))
  );
  const parallels = Array.from({ length: (2 * TOP) / STEP + 1 }, (_, no) =>
    line(360 / FINE, step => ({ lon: step * FINE, lat: no * STEP - TOP }))
  );
  return [...meridians, ...parallels];
};
