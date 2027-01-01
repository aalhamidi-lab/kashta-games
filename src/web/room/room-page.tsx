import { GameScreen } from "#web/room/game-screen.tsx";
import { LinkProblem } from "#web/room/link-problem.tsx";
import { LiveRoom } from "#web/room/live-room.tsx";

interface RoomPageProps {
  code: string;
  doorKey: string | null;
}

export const RoomPage = ({ code, doorKey }: RoomPageProps) => (
  <LiveRoom code={code} doorKey={doorKey} whenLost={(link, enter) => <LinkProblem link={link} enter={enter} />}>
    <GameScreen />
  </LiveRoom>
);
