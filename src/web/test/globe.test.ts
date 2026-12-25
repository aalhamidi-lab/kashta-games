import { describe, expect, it } from "vitest";

import { areClose, COUNTRIES } from "#content/countries.ts";
import { flatFor, flatten, turnedTo } from "#web/globe/flat.ts";
import { cameraAt, cameraForPick, flightTo } from "#web/globe/flight.ts";
import { momentOf } from "#web/globe/motion.ts";
import { cameraForAnswer } from "#web/globe/overview.ts";
import { landUnder, pickAt } from "#web/globe/pick.ts";
import { pressOn } from "#web/globe/press.ts";
import { angleBetween, placeUnder, pulledBy, spotOf, vectorAt, within, type Camera } from "#web/globe/sphere.ts";
import raw from "#web/globe/world.json";
import { worldFrom, type Land } from "#web/globe/world.ts";

const world = worldFrom(raw);
const frame = { width: 358, height: 380 };
const home: Camera = { lon: 35, lat: 24, zoom: 1.25 };
const countries = world.lands.filter(({ isCountry }) => isCountry);

const land = (id: string): Land => {
  const found = world.lands.find(one => one.id === id);
  if (found === undefined) throw new Error(`${id} is not drawn`);
  return found;
};

const pressAt = (id: string, camera: Camera) =>
  pickAt(world, spotOf(land(id).middle, camera, frame), { camera, frame });

describe("the map of the globe", () => {
  it("draws every country there is a name for", () => {
    expect(countries.map(({ id }) => id).sort()).toEqual([...COUNTRIES.keys()].sort());
  });

  it("has somebody next door to every country, who says the same about it", () => {
    for (const { id, near } of COUNTRIES.values()) {
      expect(near.length, id).toBeGreaterThan(0);
      for (const other of near) expect(areClose(other, id), `${other} and ${id}`).toBe(true);
    }
  });

  it("gives countries that are next to each other different colours", () => {
    const tints = new Map(countries.map(({ id, tint }) => [id, tint]));
    for (const { id, near } of COUNTRIES.values()) {
      for (const other of near) expect(tints.get(other), `${other} and ${id}`).not.toBe(tints.get(id));
    }
  });

  it("shows the whole land between the sea and the river as one country", () => {
    const places = [
      { lon: 35.2, lat: 31.78 },
      { lon: 34.4, lat: 31.45 },
      { lon: 35.0, lat: 32.78 },
      { lon: 34.95, lat: 29.6 },
    ];
    expect(places.map(place => landUnder(world, place)?.id)).toEqual(["PS", "PS", "PS", "PS"]);
  });

  it.each([
    ["SA", 46.7, 24.7],
    ["MA", -13.2, 25.2],
    ["YE", 53.9, 12.5],
    ["EG", 34.0, 28.5],
    ["SY", 35.8, 33.1],
    ["ZA", 24, -30],
    ["LS", 28.3, -29.5],
    ["TZ", 39.35, -6.1],
    ["ID", 115.15, -8.4],
  ])("knows that %s is at %d, %d", (id, lon, lat) => {
    expect(landUnder(world, { lon, lat })?.id).toBe(id);
  });

  it("finds nobody in the ocean, nor in the south pole", () => {
    expect(landUnder(world, { lon: -30, lat: 30 })).toBeNull();
    expect(landUnder(world, { lon: 0, lat: -85 })).toBeNull();
  });
});

describe("pressing a country", () => {
  it("finds each of them where it lies, once the globe has come close enough", () => {
    for (const { id, place, isTiny } of countries) {
      const camera = { ...place, zoom: isTiny ? 14 : 6 };
      expect(pressAt(id, camera), id).toBe(id);
    }
  });

  it("needs no more than a few presses on the same spot of the ground to get to any of them", () => {
    const presses = countries.map(({ id, middle, place }) => {
      let camera: Camera = { ...home, ...place };
      let lit: string | null = null;
      for (let count = 1; count <= 6; count += 1) {
        const pressed = pressOn(world, { spot: spotOf(middle, camera, frame), lit }, { camera, frame });
        lit = pressed.country;
        if (lit === id) return { id, count };
        camera = within(pressed.camera ?? camera);
      }
      return { id, count: Infinity };
    });
    expect(presses.filter(({ count }) => count > 4)).toEqual([]);
    expect(presses.filter(({ count }) => count === 1).length).toBeGreaterThan(150);
  });

  it.each([
    ["on the smallest phone", 288, 135],
    ["on a phone held sideways", 313, 197],
    ["on a large phone", 380, 460],
  ])("means the country whose middle is under the finger, however small it looks there: %s", (_, width, height) => {
    const small = { width, height };
    const seen = countries.map(({ id, middle, place }) => {
      const camera = { ...within({ ...place, zoom: 1 }) };
      return [id, pickAt(world, spotOf(middle, camera, small), { camera, frame: small })];
    });
    // why: from this far a finger covers all of Italy, so the two inside of it need a closer look.
    expect(seen.filter(([id, pressed]) => id !== pressed)).toEqual([
      ["SM", "IT"],
      ["VA", "IT"],
    ]);
  });

  it.each([
    ["IT", 358, 212],
    ["IT", 328, 276],
    ["IT", 288, 135],
    ["MY", 358, 212],
    ["MY", 328, 276],
  ])("counts %s wherever a finger is on it, and not a dot inside or beside it, on a globe of %d by %d", (id, w, h) => {
    const small = { width: w, height: h };
    const { place, reach } = land(id);
    const camera = { ...within({ ...place, lon: place.lon + 15, zoom: home.zoom }) };
    const steps = Array.from({ length: 25 }, (_, step) => ((step - 12) / 12) * reach * 3 * (180 / Math.PI));
    const spots = steps
      .flatMap(up => steps.map(right => ({ lon: place.lon + right, lat: place.lat + up })))
      .filter(spot => landUnder(world, spot)?.id === id);
    expect(spots.length).toBeGreaterThan(20);
    const pressed = spots.map(spot => pickAt(world, spotOf(vectorAt(spot), camera, small), { camera, frame: small }));
    expect(new Set(pressed)).toEqual(new Set([id]));
  });

  it("draws the finger to an island that is hard to hit, and to a coast, but not from the open sea", () => {
    const camera = { lon: 50.5, lat: 26, zoom: 8 };
    const { x, y } = spotOf(land("BH").middle, camera, frame);
    const press = (away: { x: number; y: number }) =>
      pickAt(world, { x: x + away.x, y: y + away.y }, { camera, frame });
    expect(press({ x: 4, y: -14 })).toBe("BH");
    expect(press({ x: -40, y: 0 })).toBe("SA");
    expect(pickAt(world, { x: 179, y: 190 }, { camera: { lon: -30, lat: 30, zoom: 2 }, frame })).toBeNull();
    expect(pickAt(world, { x: 2, y: 2 }, { camera: { ...home, zoom: 1 }, frame })).toBeNull();
  });

  it("comes closer for a small country, and stays where it is for a large one", () => {
    expect(cameraForPick(land("EG"), home, frame)).toBeNull();
    const camera = cameraForPick(land("LB"), home, frame);
    expect(camera?.zoom).toBeGreaterThan(5);
    expect(cameraForPick(land("LB"), camera ?? home, frame)).toBeNull();
  });
});

describe("showing the answer", () => {
  const isShown = (id: string, camera: Camera, room: number) => {
    const { x, y, isFront } = spotOf(land(id).middle, camera, frame);
    return isFront && x > room && x < frame.width - room && y > room && y < frame.height - room;
  };

  it("puts it in the middle when nobody pressed elsewhere", () => {
    for (const id of ["MA", "KW", "RU", "FJ", "NZ"]) {
      expect(angleBetween(cameraForAnswer(land(id), [], frame), land(id).place)).toBeCloseTo(0, 5);
    }
  });

  it("comes as close as it can with every press beside it in the picture", () => {
    const pressed = ["EG", "YE", "TR"];
    const camera = cameraForAnswer(
      land("KW"),
      pressed.map(id => land(id).place),
      frame
    );
    expect(["KW", ...pressed].filter(id => !isShown(id, camera, 50))).toEqual([]);
    expect(isShown("YE", { ...camera, zoom: camera.zoom * 1.5 }, 50)).toBe(false);
  });

  it("does not step back for someone who pressed far away, unless nobody pressed near", () => {
    const [near, far, farthest] = [land("TN").place, land("SA").place, land("JP").place];
    const close = cameraForAnswer(land("MA"), [near], frame);
    expect(cameraForAnswer(land("MA"), [near, far, farthest], frame)).toEqual(close);
    expect(isShown("SA", cameraForAnswer(land("MA"), [far, farthest], frame), 50)).toBe(true);
    expect(cameraForAnswer(land("MA"), [farthest], frame)).toEqual(cameraForAnswer(land("MA"), [], frame));
  });
});

describe("drawing the globe", () => {
  const sight = { camera: { ...home, zoom: 1 }, frame };
  const drawn = world.lines.map(({ vectors }) => {
    const flat = flatFor(vectors);
    flatten(vectors, turnedTo(sight), flat);
    const spots = Array.from({ length: flat.length / 2 }, (_, at) => ({
      x: flat.spots[2 * at] ?? 0,
      y: flat.spots[2 * at + 1] ?? 0,
    }));
    return { vectors, spots };
  });

  it("leaves out the bends of a coast that are too small for the screen", () => {
    for (const { spots } of drawn) {
      const steps = spots.slice(1).map(({ x, y }, at) => Math.hypot(x - (spots[at]?.x ?? 0), y - (spots[at]?.y ?? 0)));
      expect(steps.slice(0, -1).filter(step => step < 0.45)).toEqual([]);
    }
  });

  it("never moves the ends of a line, where the next one goes on", () => {
    for (const { vectors, spots } of drawn) {
      for (const [spot, [x = 0, y = 0, z = 0]] of [
        [spots[0], vectors.subarray(0, 3)],
        [spots.at(-1), vectors.subarray(-3)],
      ] as const) {
        const end = spotOf([x, y, z], sight.camera, frame);
        if (!end.isFront) continue;
        expect(spot?.x).toBeCloseTo(end.x, 2);
        expect(spot?.y).toBeCloseTo(end.y, 2);
      }
    }
  });
});

describe("turning the globe", () => {
  it("brings back the place under every spot", () => {
    for (const spot of [
      { x: 179, y: 190 },
      { x: 60, y: 120 },
      { x: 300, y: 300 },
    ]) {
      const place = placeUnder(spot, home, frame);
      const back = place === null ? null : spotOf(vectorAt(place), home, frame);
      expect(back?.x).toBeCloseTo(spot.x, 3);
      expect(back?.y).toBeCloseTo(spot.y, 3);
    }
  });

  it("follows the finger, and stops before a pole", () => {
    const { lon, lat } = pulledBy(home, { x: 40, y: 0 }, frame);
    expect([lon < home.lon, lat]).toEqual([true, home.lat]);
    expect(pulledBy(home, { x: 0, y: 5000 }, frame).lat).toBeLessThan(90);
    expect(Math.abs(pulledBy({ lon: 179, lat: 0, zoom: 1 }, { x: -40, y: 0 }, frame).lon)).toBeLessThanOrEqual(180);
  });

  it("flies the short way around, and steps back when it is far", () => {
    const from = cameraForAnswer(land("JP"), [], frame);
    const flight = flightTo(from, cameraForAnswer(land("MX"), [], frame));
    const middle = cameraAt(flight, flight.lasts / 2);
    expect(Math.abs(middle.lon)).toBeGreaterThan(150);
    expect(middle.zoom).toBeLessThan(from.zoom);
    const last = momentOf({ kind: "flight", flight }, flight.lasts, frame);
    expect(last.isOver).toBe(true);
    expect(angleBetween(last.camera, flight.to)).toBeCloseTo(0, 5);
    expect(cameraAt(flight, 0).lon).toBeCloseTo(from.lon, 5);
  });

  it("rolls on a little after a finger has let go, and comes to rest", () => {
    const roll = { kind: "roll", from: home, speed: { x: 1, y: 0 } } as const;
    const [soon, later, rest] = [100, 600, 3000].map(elapsed => momentOf(roll, elapsed, frame));
    expect(soon?.camera.lon).toBeLessThan(home.lon);
    expect(later?.camera.lon).toBeLessThan(soon?.camera.lon ?? 0);
    expect([soon?.isOver, rest?.isOver]).toEqual([false, true]);
  });
});
