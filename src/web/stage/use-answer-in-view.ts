import { useLayoutEffect, useRef } from "react";

// what: keeps whatever is marked with data-answer in sight above the card that rises over the question.
export const useAnswerInView = () => {
  const cardRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const card = cardRef.current;
    const answer = document.querySelector<HTMLElement>("[data-answer]");
    const { style } = document.documentElement;
    const fit = () => {
      // why: the card leaves room for the answer above itself, so its own height is known only after that of the answer.
      style.setProperty("--answer", `${answer?.offsetHeight ?? 0}px`);
      style.setProperty("--covered", `${card?.offsetHeight ?? 0}px`);
      answer?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    };
    fit();
    // why: a phone may be turned while the answer shows, and the card may grow by a line when a name is added.
    const watcher = new ResizeObserver(() => requestAnimationFrame(fit));
    for (const part of [answer, card]) if (part !== null) watcher.observe(part);
    return () => {
      watcher.disconnect();
      style.removeProperty("--answer");
      style.removeProperty("--covered");
    };
  }, []);
  return cardRef;
};
