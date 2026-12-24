const isWritten = (part: Element | null) => part instanceof HTMLInputElement || part instanceof HTMLTextAreaElement;

// why: Android makes the page shorter when its keyboard comes, and the box that is written in may end up below its edge.
export const keepWritingInSight = () => {
  window.addEventListener("resize", () => {
    const { activeElement } = document;
    if (isWritten(activeElement)) activeElement.scrollIntoView({ block: "nearest" });
  });
};
