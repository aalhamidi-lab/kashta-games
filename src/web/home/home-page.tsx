import { counted, type CountedNoun } from "#web/copy/arabic.ts";
import { CodeForm } from "#web/home/code-form.tsx";
import { Directions } from "#web/home/directions.tsx";
import { Ingredients } from "#web/home/ingredients.tsx";
import { StartButton } from "#web/home/start-button.tsx";
import { useHome } from "#web/home/use-home.ts";
import { InstallStrip } from "#web/install/install-strip.tsx";
import { UpdateNotice } from "#web/news/update-notice.tsx";
import { VersionButton } from "#web/news/version-button.tsx";
import { WelcomeBack } from "#web/news/welcome-back.tsx";
import { OfflineNote } from "#web/offline/offline-note.tsx";
import { Art } from "#web/ui/art.tsx";
import { Credit } from "#web/ui/credit.tsx";
import { Grains } from "#web/ui/grains.tsx";
import { LinkStrip } from "#web/ui/link-strip.tsx";

import styles from "#web/home/home.module.css";

const PLAYING: CountedNoun = {
  one: "واحد يلعب الحين",
  two: "اثنين يلعبون الحين",
  few: "يلعبون الحين",
  many: "يلعبون الحين",
};

export const HomePage = () => {
  const { online, tagline, removed } = useHome();
  return (
    <main className={styles.home}>
      <header className={styles.hero}>
        <Grains kind="salt" />
        <h1>
          <Art name="logo" label="ملح اللمّة" className={styles.logo} />
        </h1>
        <p className={styles.tagline}>{tagline}</p>
        <p className={styles.online}>{online > 0 && counted(online, PLAYING)}</p>
      </header>
      <section className={styles.start}>
        <StartButton />
        <p className={styles.under}>تصير مدير اللمّة من جوالك، وترسل الرابط لربعك يسجّلون أسماءهم ويلعبون من جوالاتهم.</p>
      </section>
      <CodeForm />
      <LinkStrip href="/solo" icon="phone" title="نلعب من جوال واحد" text="بدون رابط ولا تسجيل">
        <OfflineNote />
      </LinkStrip>
      <InstallStrip />
      <Directions />
      <Ingredients removed={removed} />
      <Credit version={<VersionButton />} />
      <WelcomeBack removed={removed} />
      <UpdateNotice removed={removed} />
    </main>
  );
};
