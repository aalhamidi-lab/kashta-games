import { useLayoutEffect, useRef } from "react";

const SMALLEST = 0.4;
const STEP = 0.04;

const shrink = (box: HTMLElement, content: HTMLElement) => {
  for (let scale = 1; scale >= SMALLEST; scale -= STEP) {
    content.style.setProperty("--fit", String(scale));
    if (content.offsetHeight <= box.clientHeight) return;
  }
};

// what: gives the content the largest size at which all of it shows, because nobody scrolls a television.
export const useFit = () => {
  const boxRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const { current: box } = boxRef;
    const { current: content } = contentRef;
    if (box === null || content === null) return undefined;

    const fit = () => shrink(box, content);
    const room = new ResizeObserver(fit);
    const words = new MutationObserver(fit);
    fit();
    room.observe(box);
    words.observe(content, { childList: true, characterData: true, subtree: true });
    content.addEventListener("load", fit, true);
    document.fonts.addEventListener("loadingdone", fit);
    return () => {
      room.disconnect();
      words.disconnect();
      content.removeEventListener("load", fit, true);
      document.fonts.removeEventListener("loadingdone", fit);
    };
  }, []);
  return { boxRef, contentRef };
};
