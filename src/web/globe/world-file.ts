import * as v from "valibot";

const NumbersSchema = v.array(v.number());

// what: the drawing of the world as scripts/world writes it. Its lines are steps on a flat map, and shapes share them.
export const WorldFileSchema = v.object({
  scale: NumbersSchema,
  start: NumbersSchema,
  arcs: v.array(NumbersSchema),
  shapes: v.array(v.object({ id: v.string(), tint: v.number(), middle: NumbersSchema, rings: v.array(NumbersSchema) })),
});

export type WorldFile = v.InferOutput<typeof WorldFileSchema>;
