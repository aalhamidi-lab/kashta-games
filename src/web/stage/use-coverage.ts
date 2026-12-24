import { useLayoutEffect, useRef } from "react";

// what: tells the page how much of it the card covers, so that whatever must be seen can scroll clear of it.
export const useCoverage = () => {
  const cardRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const { style } = document.documentElement;
    style.setProperty("--covered", `${cardRef.current?.offsetHeight ?? 0}px`);
    return () => {
      style.removeProperty("--covered");
    };
  }, []);
  return cardRef;
};
