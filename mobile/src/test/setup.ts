// what: Bun has no native storage and no window, so tests replace the one and tell TanStack Query it is on a phone.
import { mock } from "bun:test";

import { environmentManager } from "@tanstack/react-query";

await mock.module("@/lib/storage", () => ({ persist: () => undefined }));

environmentManager.setIsServer(() => false);
