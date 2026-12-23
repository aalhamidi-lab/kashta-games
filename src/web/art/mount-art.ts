import brand from "#web/art/brand.svg?raw";
import characters from "#web/art/characters.svg?raw";
import icons from "#web/art/icons.svg?raw";
import segments from "#web/art/segments.svg?raw";

const mount = (source: string) => {
  const { documentElement } = new DOMParser().parseFromString(source, "image/svg+xml");
  documentElement.setAttribute("aria-hidden", "true");
  // why: patterns and shapes inside a hidden drawing are not painted, so it is kept but given no size.
  documentElement.setAttribute("style", "position:absolute;width:0;height:0;overflow:hidden");
  document.body.prepend(document.importNode(documentElement, true));
};

// what: puts every drawing in the page once, and each use of it only points there.
export const mountArt = () => {
  for (const source of [icons, segments, characters, brand]) mount(source);
};
