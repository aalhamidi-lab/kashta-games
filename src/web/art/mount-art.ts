import brand from "#web/art/brand.svg?raw";
import characters from "#web/art/characters.svg?raw";
import icons from "#web/art/icons.svg?raw";
import segments from "#web/art/segments.svg?raw";

const mount = (source: string) => {
  const { documentElement } = new DOMParser().parseFromString(source, "image/svg+xml");
  const drawing = document.importNode(documentElement, true);
  drawing.setAttribute("aria-hidden", "true");
  drawing.classList.add("drawings");
  document.body.prepend(drawing);
};

// what: puts every drawing in the page once, and each use of it only points there.
export const mountArt = () => {
  for (const source of [icons, segments, characters, brand]) mount(source);
};
