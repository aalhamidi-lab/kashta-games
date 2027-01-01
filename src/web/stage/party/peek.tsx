import { useState } from "react";

import type { OutsiderView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { SecretCard } from "#web/stage/party/secret-card.tsx";
import { useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";

// what: a second look at one's own word. A phone that everyone holds in turn never offers it.
export const Peek = ({ game: { mine, topic } }: { game: OutsiderView }) => {
  const [isOpen, setIsOpen] = useState(false);
  const { isOnePhone } = useView();
  if (mine === null || isOnePhone) return null;
  const turnOver = () => {
    playCue("flip");
    setIsOpen(!isOpen);
  };
  return (
    <>
      {isOpen && <SecretCard card={mine} topic={topic} />}
      <Button isWide onClick={turnOver}>
        {isOpen ? "خبّها" : "ذكّرني بكلمتي"}
      </Button>
    </>
  );
};
