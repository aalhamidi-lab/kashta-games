import brand from "#web/art/brand.svg?raw";
import characters from "#web/art/characters.svg?raw";
import type { ArtName } from "#web/ui/art.tsx";

// why: a canvas can only paint a picture file, so the drawing becomes one with everything it points to.
export const artImage = async (name: ArtName, width: number, height: number) => {
  const size = `width="${width}" height="${height}"`;
  const source = `<svg xmlns="http://www.w3.org/2000/svg" ${size}>${characters}${brand}<use href="#${name}" ${size} /></svg>`;
  const address = URL.createObjectURL(new Blob([source], { type: "image/svg+xml" }));
  try {
    const image = new Image(width, height);
    image.src = address;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(address);
  }
};
