import { useState } from "react";

import type { OutsiderView } from "#game/index.ts";
import { SecretCard } from "#web/stage/party/secret-card.tsx";
import { useIsOnePhone } from "#web/table/use-is-one-phone.ts";
import { Button } from "#web/ui/button.tsx";

// what: a second look at one's own word. A phone that everyone holds in turn never offers it.
export const Peek = ({ game: { mine, topic } }: { game: OutsiderView }) => {
  const [isOpen, setIsOpen] = useState(false);
  const isOnePhone = useIsOnePhone();
  if (mine === null || isOnePhone) return null;
  return (
    <>
      {isOpen && <SecretCard card={mine} topic={topic} />}
      <Button isWide onClick={() => setIsOpen(!isOpen)}>
        {isOpen ? "خبّها" : "ذكّرني بكلمتي"}
      </Button>
    </>
  );
};
