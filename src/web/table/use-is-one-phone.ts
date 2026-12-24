import { isOnOnePhone } from "#web/table/one-phone.ts";
import { useTable, useView } from "#web/table/use-table.ts";

// what: whether everyone plays around this one phone, so that one answer stands for the whole table.
export const useIsOnePhone = () => {
  const { isSolo } = useTable();
  const view = useView();
  return isSolo || isOnOnePhone(view);
};
