import { DoorKeyButton } from "#web/host/door-key-button.tsx";
import { ScreenButton } from "#web/host/screen-button.tsx";

// what: the two things a host may set up before the game, and most evenings need neither.
export const HostWays = () => (
  <>
    <ScreenButton />
    <DoorKeyButton />
  </>
);
