import { useState } from "react";

import { ManageSheet } from "#web/host/manage-sheet.tsx";
import { Button } from "#web/ui/button.tsx";
import { Icon } from "#web/ui/icon.tsx";

// why: a new host cannot know that the game goes up on a television.
export const ScreenButton = () => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button tone="mist" size="small" isWide onClick={() => setIsOpen(true)}>
        <Icon name="tv" />
        على التلفزيون
      </Button>
      {isOpen && <ManageSheet first="screen" onClose={() => setIsOpen(false)} />}
    </>
  );
};
