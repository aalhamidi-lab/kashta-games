import { LiveRoom } from "#web/room/live-room.tsx";
import { TvDoor } from "#web/tv/tv-door.tsx";
import { TvScreen } from "#web/tv/tv-screen.tsx";

// what: the game on a television. It shows what everyone at the table may see, and takes no part in the game.
export const TvPage = ({ code }: { code: string | null }) =>
  code === null ? (
    <TvDoor />
  ) : (
    <LiveRoom key={code} code={code} isScreen whenLost={link => <TvDoor problem={link} />}>
      <TvScreen />
    </LiveRoom>
  );
