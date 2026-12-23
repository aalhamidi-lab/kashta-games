import { useEffect, useRef } from "react";

// what: opens a dialog as soon as it is on the page, and hands the page back when it goes.
export const useModal = () => {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return ref;
};
