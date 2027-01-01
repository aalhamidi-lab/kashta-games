import { HOST_GUIDE, PLAYER_GUIDE, SOLO_GUIDE } from "#web/copy/guides.ts";
import { REFUSAL_TEXT } from "#web/copy/messages.ts";
import { AddName } from "#web/host/add-name.tsx";
import { ChangeCode } from "#web/host/change-code.tsx";
import { ScreenButton } from "#web/host/screen-button.tsx";
import { WayChoice } from "#web/host/way-choice.tsx";
import { MixCard } from "#web/mix/mix-card.tsx";
import { NewsStrip } from "#web/news/news-strip.tsx";
import { UpdateNotice } from "#web/news/update-notice.tsx";
import { WelcomeBack } from "#web/news/welcome-back.tsx";
import { Invite } from "#web/room/invite.tsx";
import { MyCharacter } from "#web/room/my-character.tsx";
import { Seated } from "#web/room/seated.tsx";
import { useTable, useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";

import styles from "#web/room/lobby.module.css";

const noteFor = (isHost: boolean, isOnePhone: boolean) => {
  if (isOnePhone) return isHost ? SOLO_GUIDE.idle : REFUSAL_TEXT.onePhone;
  return (isHost ? HOST_GUIDE : PLAYER_GUIDE).idle;
};

export const Lobby = () => {
  const { isSolo } = useTable();
  const { settings, isHost, isOnePhone, removed } = useView();
  return (
    <section className={styles.lobby}>
      <div className={styles.hero}>
        <Art name="mascot-hello" className={styles.mascot} />
        <h1 className={styles.title}>{settings.title}</h1>
        <p className={styles.note}>{noteFor(isHost, isOnePhone)}</p>
      </div>
      <div className={styles.cards}>
        {isHost && !isSolo && <WayChoice />}
        {isHost && isOnePhone && <AddName />}
        {isHost && isOnePhone && <Seated />}
        {isHost && isOnePhone && !isSolo && <ScreenButton />}
        <MyCharacter />
        {!isOnePhone && <Invite besideCode={isHost && <ChangeCode />}>{isHost && <ScreenButton />}</Invite>}
        <MixCard />
        {isSolo && <p className={styles.aside}>تبونها على التلفزيون؟ ابدأ لعبة جديدة واختر «من جوال واحد».</p>}
        {isHost && !isSolo && <NewsStrip removed={removed} />}
      </div>
      {!isHost && <WelcomeBack removed={removed} />}
      <UpdateNotice removed={removed} />
    </section>
  );
};
