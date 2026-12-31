import { useEffect } from "react";

import { releasesWithout } from "#web/copy/releases.ts";
import { useHome } from "#web/home/use-home.ts";
import { ReleaseList } from "#web/news/release-list.tsx";
import { markNewsSeen } from "#web/news/seen-news.ts";
import { UpdateNotice } from "#web/news/update-notice.tsx";
import { Art } from "#web/ui/art.tsx";
import { Credit } from "#web/ui/credit.tsx";

import styles from "#web/news/news-page.module.css";

export const NewsPage = () => {
  const { removed } = useHome();
  useEffect(markNewsSeen, []);
  return (
    <main className={styles.page}>
      <header className={styles.head}>
        <Art name="mascot-hello" className={styles.mascot} />
        <h1 className={styles.title}>وش الجديد؟</h1>
      </header>
      <div className={styles.list}>
        <ReleaseList releases={releasesWithout(removed)} />
      </div>
      <a href="/" className={styles.back}>
        الصفحة الرئيسية
      </a>
      <Credit />
      <UpdateNotice removed={removed} />
    </main>
  );
};
