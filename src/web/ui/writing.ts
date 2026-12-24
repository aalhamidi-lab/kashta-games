const isWritten = (part: Element | null) => part instanceof HTMLInputElement || part instanceof HTMLTextAreaElement;

const show = (part: Element) => part.scrollIntoView({ block: "nearest" });

// why: Android makes the page shorter when its keyboard comes, and the box that is written in may end up below its edge.
export const keepWritingInSight = () => {
  let height = window.innerHeight;
  window.addEventListener("resize", () => {
    // why: the page gets taller when a finger pulls it and the browser's own bars go away, and then the finger decides.
    const isShorter = window.innerHeight < height;
    height = window.innerHeight;
    const { activeElement } = document;
    if (isShorter && isWritten(activeElement)) show(activeElement);
  });
  // why: a browser brings back a box that is off the page, and does not know of the bar that lies over the page.
  document.addEventListener("input", ({ target }) => {
    if (target instanceof HTMLInputElement) show(target);
  });
};
