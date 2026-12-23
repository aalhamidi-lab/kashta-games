import * as v from "valibot";

const PREFIX = "milh:";

// why: private windows refuse to store anything, and what is stored may come from an older page.
export const readSaved = <Shape extends v.GenericSchema>(name: string, shape: Shape): v.InferOutput<Shape> | null => {
  try {
    const { success, output } = v.safeParse(shape, JSON.parse(localStorage.getItem(PREFIX + name) ?? "null"));
    return success ? output : null;
  } catch {
    return null;
  }
};

export const save = (name: string, value: unknown) => {
  try {
    localStorage.setItem(PREFIX + name, JSON.stringify(value));
  } catch {
    // why: a full or closed storage costs only convenience.
  }
};
