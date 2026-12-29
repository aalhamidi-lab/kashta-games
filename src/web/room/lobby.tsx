import { HOST_GUIDE, PLAYER_GUIDE, SOLO_GUIDE } from "#web/copy/guides.ts";
import { AddGuest } from "#web/host/add-guest.tsx";
import { ChangeCode } from "#web/host/change-code.tsx";
import { HostWays } from "#web/host/host-ways.tsx";
import { MixCard } from "#web/mix/mix-card.tsx";
import { NewsStrip } from "#web/news/news-strip.tsx";
import { Invite } from "#web/room/invite.tsx";
import { MyCharacter } from "#web/room/my-character.tsx";
import { useTable, useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";

import styles from "#web/room/lobby.module.css";

export const Lobby = () => {
  const { isSolo } = useTable();
  const { settings, isHost, removed } = useView();
  const hostGuide = isSolo ? SOLO_GUIDE : HOST_GUIDE;
  // why: a host has people to bring in first, and whoever waits has the time to read.
  const news = <NewsStrip removed={removed} />;
  return (
    <section className={styles.lobby}>
      <div className={styles.hero}>
        <Art name="mascot-hello" className={styles.mascot} />
        <h1 className={styles.title}>{settings.title}</h1>
        <p className={styles.note}>{(isHost ? hostGuide : PLAYER_GUIDE).idle}</p>
      </div>
      {isSolo ? (
        <>
          <AddGuest />
          <MixCard />
        </>
      ) : (
        <div className={styles.cards}>
          <MyCharacter />
          {!isHost && news}
          <Invite besideCode={isHost && <ChangeCode />}>{isHost && <HostWays />}</Invite>
          <MixCard />
          {isHost && news}
        </div>
      )}
    </section>
  );
};
