import { observable } from "@legendapp/state";

import { persist } from "@/lib/storage";
import { newId } from "@/utils/new-id";

interface DeviceState {
  pid: string;
}

export const device$ = observable<DeviceState>({ pid: "" });

persist(device$, "device");

// what: this id is how the server recognises a player who closed the app and came back.
if (device$.pid.peek() === "") device$.pid.set(newId());
