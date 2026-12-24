import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import * as v from "valibot";

const TOOL = "mapshaper@0.8.29";

const LEFT_OUT = new Set(
  `PGA SCR CSI ATC CLP UMI HMD IOA SGS ATF IOT PCN NFK NIU WLF SHN COK PYF SPM BMU AIA MSR VGB VIR TCA CYM GUM MNP ASM
   BLM MAF SXM ABW CUW GIB GGY JEY IMN FRO BRI`.split(/\s+/)
);

// why: the source draws these apart, and here each belongs to the country it stands beside.
const JOINED = new Map(
  "ISR:PS PSX:PS KOS:XK USG:CU ESB:CY WSB:CY HKG:CN MAC:CN ALD:FI BRT:EG"
    .split(" ")
    .map((pair): [string, string] => [pair.slice(0, 3), pair.slice(4)])
);
const PALESTINE = "PSX";

// why: the source writes the name of Indonesia on its westernmost island, far from the middle of the country.
const MOVED = new Map<string, Point>([["ID", [113.9, -0.8]]]);

// why: the Arab world is looked at from close by, and nobody will miss a bend in the coast of Siberia.
const METRES: readonly [string, number][] = [
  ["SA AE QA BH KW OM YE IQ SY LB PS JO EG", 2500],
  ["SD LY TN DZ MA MR SO DJ KM TR IR CY GR IT ES FR DE GB IE PT NL BE CH AT DK CZ SI HR BA RS", 5500],
  ["ME XK AL MK BG HU SK LU LI MC AD SM VA MT ER ET GE AM AZ SG MV MU SC", 5500],
  ["CA RU GL AQ AU US NO CL BR", 22_000],
];
const OTHER_METRES = 10_000;

const pointSchema = v.tuple([v.number(), v.number()]);
export type Point = v.InferOutput<typeof pointSchema>;

const SourceSchema = v.object({
  features: v.array(
    v.object({
      properties: v.object({
        ADM0_A3: v.string(),
        ISO_A2_EH: v.string(),
        LABEL_X: v.number(),
        LABEL_Y: v.number(),
      }),
      geometry: v.unknown(),
    })
  ),
});

const ringsSchema = v.array(v.array(v.number()));

const DrawnSchema = v.object({
  transform: v.object({ scale: pointSchema, translate: pointSchema }),
  arcs: v.array(v.array(pointSchema)),
  objects: v.record(
    v.string(),
    v.object({
      geometries: v.array(
        v.variant("type", [
          v.object({ type: v.literal("Polygon"), id: v.string(), arcs: ringsSchema }),
          v.object({ type: v.literal("MultiPolygon"), id: v.string(), arcs: v.array(ringsSchema) }),
        ])
      ),
    })
  ),
});

export interface Shape {
  id: string;
  rings: number[][];
}

export interface WorldMap {
  scale: Point;
  start: Point;
  // what: every stretch of coast or border once, as steps from its first point. A ring of a shape is a row of them.
  arcs: Point[][];
  shapes: Shape[];
  middles: ReadonlyMap<string, Point>;
}

const detail = () => {
  const steps = METRES.map(([ids, metres]) => `"${ids}".split(" ").includes(id) ? ${metres} : `);
  return `${steps.join("")}${OTHER_METRES}`;
};

const simplified = (features: unknown[]) => {
  const folder = mkdtempSync(join(tmpdir(), "world-"));
  const [input, output] = [join(folder, "in.json"), join(folder, "out.json")];
  writeFileSync(input, JSON.stringify({ type: "FeatureCollection", features }));
  const command = [
    ["-dissolve", "id"],
    ["-simplify", "variable", "weighted", "keep-shapes", `interval=${detail()}`],
    // why: a piece that two countries both claim is missing from the source, and would show as a lake.
    ["-clean", "gap-fill-area=14000km2"],
    ["-o", output, "format=topojson", "quantization=20000", "id-field=id"],
  ];
  execFileSync("npx", ["--yes", TOOL, input, ...command.flat()], { stdio: "inherit" });
  return v.parse(DrawnSchema, JSON.parse(readFileSync(output, "utf8")));
};

// what: the map of the source as this game draws it, still with every small island.
export const readMap = (path: string): WorldMap => {
  const { features } = v.parse(SourceSchema, JSON.parse(readFileSync(path, "utf8")));
  const kept = features
    .filter(({ properties }) => !LEFT_OUT.has(properties.ADM0_A3))
    .map(({ properties, geometry }) => ({
      id: JOINED.get(properties.ADM0_A3) ?? properties.ISO_A2_EH,
      properties,
      geometry,
    }));
  const { transform, arcs, objects } = simplified(
    kept.map(({ id, geometry }) => ({ type: "Feature", properties: { id }, geometry }))
  );
  const shapes = Object.values(objects)
    .flatMap(({ geometries }) => geometries)
    .map(shape => ({ id: shape.id, rings: shape.type === "Polygon" ? shape.arcs : shape.arcs.flat() }));
  // why: of the pieces of one country, the one that carries its own code is where its middle lies.
  const own = kept.filter(({ id, properties }) => properties.ISO_A2_EH === id || properties.ADM0_A3 === PALESTINE);
  const middles = new Map(
    own.map(({ id, properties }): [string, Point] => [id, MOVED.get(id) ?? [properties.LABEL_X, properties.LABEL_Y]])
  );
  if (middles.size < own.length) throw new Error("two pieces of one country both say where its middle is");
  return { scale: transform.scale, start: transform.translate, arcs, shapes, middles };
};
