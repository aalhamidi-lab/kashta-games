import * as v from "valibot";

import raw from "#content/bank.json";
import { BankSchema } from "#content/schema.ts";

export const bundledBank = v.parse(BankSchema, raw);
