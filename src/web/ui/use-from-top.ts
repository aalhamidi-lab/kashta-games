import { useLayoutEffect, useRef } from "react";

// why: a sheet that was scrolled down for one thing would show the next from its middle, with the start out of sight.
export const useFromTop = () => {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    ref.current?.parentElement?.scrollTo(0, 0);
  }, []);
  return ref;
};
