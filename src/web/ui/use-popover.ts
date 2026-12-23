import { useEffect, useRef } from "react";

// why: an open sheet covers the rest of the page, and only a popover opened after it can show above it.
export const usePopover = (key: number | undefined) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = ref.current;
    if (box === null || key === undefined || typeof box.showPopover !== "function") return undefined;
    box.showPopover();
    return () => box.hidePopover();
  }, [key]);
  return ref;
};
