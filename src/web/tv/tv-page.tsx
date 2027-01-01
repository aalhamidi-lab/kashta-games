import { LiveRoom } from "#web/room/live-room.tsx";
import { asksForKey } from "#web/room/use-locked-door.ts";
import { TvDoor } from "#web/tv/tv-door.tsx";
import { TvKey } from "#web/tv/tv-key.tsx";
import { TvScreen } from "#web/tv/tv-screen.tsx";

// what: the game on a television. It shows what everyone at the table may see, and takes no part in the game.
interface TvPageProps {
  code: string | null;
  doorKey: string | null;
}

export const TvPage = ({ code, doorKey }: TvPageProps) =>
  code === null ? (
    <TvDoor />
  ) : (
    <LiveRoom
      key={code}
      code={code}
      doorKey={doorKey}
      isScreen
      whenLost={(link, enter) => (asksForKey(link) ? <TvKey link={link} enter={enter} /> : <TvDoor problem={link} />)}
    >
      <TvScreen />
    </LiveRoom>
  );
