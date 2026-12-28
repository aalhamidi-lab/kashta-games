import { Invite } from "#web/room/invite.tsx";
import { Sheet } from "#web/ui/sheet.tsx";

export const InviteSheet = ({ onClose }: { onClose: () => void }) => (
  <Sheet title="نادِ الربع" onClose={onClose}>
    <Invite />
  </Sheet>
);
