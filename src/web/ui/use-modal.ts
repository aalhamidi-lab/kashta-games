import { useEffect, useRef } from "react";

import { playCue } from "#web/sound/cues.ts";

// what: opens a dialog as soon as it is on the page, and hands the page back when it goes.
export const useModal = () => {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    playCue("open");
    return () => dialog?.close();
  }, []);
  return ref;
};
