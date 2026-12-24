import { GameScreen } from "#web/room/game-screen.tsx";
import { LinkProblem } from "#web/room/link-problem.tsx";
import { LiveRoom } from "#web/room/live-room.tsx";

export const RoomPage = ({ code }: { code: string }) => (
  <LiveRoom code={code} whenLost={link => <LinkProblem link={link} />}>
    <GameScreen />
  </LiveRoom>
);
