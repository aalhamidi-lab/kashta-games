import { useLayoutEffect, useRef } from "react";

const GLIDE_MS = 700;

// what: leads the page to one of its parts, and then looks again whether it got there.
const makeGuide = (part: HTMLElement | null) => {
  let landing = 0;
  const letGo = () => window.clearTimeout(landing);
  const lead = () => {
    part?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    letGo();
    // why: Safari drops such a glide now and then, and the answer would stay under the card.
    landing = window.setTimeout(() => part?.scrollIntoView({ block: "nearest" }), GLIDE_MS);
  };
  return { lead, letGo };
};

// what: keeps whatever is marked with data-answer in sight above the card that rises over the question.
export const useAnswerInView = () => {
  const cardRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const card = cardRef.current;
    const answer = document.querySelector<HTMLElement>("[data-answer]");
    const { style } = document.documentElement;
    const { lead, letGo } = makeGuide(answer);
    const fit = () => {
      // why: the card leaves room for the answer above itself, so its own height is known only after that of the answer.
      style.setProperty("--answer", `${answer?.offsetHeight ?? 0}px`);
      style.setProperty("--covered", `${card?.offsetHeight ?? 0}px`);
      lead();
    };
    fit();
    // why: a phone may be turned while the answer shows, and the card may grow by a line when a name is added.
    const watcher = new ResizeObserver(() => requestAnimationFrame(fit));
    for (const part of [answer, card]) if (part !== null) watcher.observe(part);
    // why: whoever moves the page by hand meanwhile wants to see something else.
    window.addEventListener("touchmove", letGo, { passive: true });
    return () => {
      letGo();
      window.removeEventListener("touchmove", letGo);
      watcher.disconnect();
      style.removeProperty("--answer");
      style.removeProperty("--covered");
    };
  }, []);
  return cardRef;
};
