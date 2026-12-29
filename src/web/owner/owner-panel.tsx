import { useState } from "react";

import { quizCategories } from "#content/categories.ts";
import type { Overview } from "#protocol/owner.ts";
import { VERSION } from "#web/copy/releases.ts";
import { ContentPanel } from "#web/owner/content-panel.tsx";
import { CreditPanel } from "#web/owner/credit-panel.tsx";
import { DefaultsPanel } from "#web/owner/defaults-panel.tsx";
import { ImagesPanel } from "#web/owner/images-panel.tsx";
import { ImportPanel } from "#web/owner/import-panel.tsx";
import { ReviewsPanel } from "#web/owner/reviews-panel.tsx";
import { SegmentsPanel } from "#web/owner/segments-panel.tsx";
import { StatsPanel } from "#web/owner/stats-panel.tsx";
import type { Change } from "#web/owner/use-owner.ts";
import { Art } from "#web/ui/art.tsx";
import { Button } from "#web/ui/button.tsx";
import { Credit } from "#web/ui/credit.tsx";
import { Tabs } from "#web/ui/tabs.tsx";

import styles from "#web/owner/owner.module.css";

const TABS = [
  { value: "stats", label: "الأرقام" },
  { value: "reviews", label: "التقييم" },
  { value: "segments", label: "الفقرات" },
  { value: "content", label: "المحتوى" },
  { value: "images", label: "الصور" },
  { value: "settings", label: "الإعدادات" },
] as const;

type Tab = (typeof TABS)[number]["value"];

interface OwnerPanelProps {
  overview: Overview;
  change: Change;
  onExit: () => void;
}

export const OwnerPanel = ({ overview, change, onExit }: OwnerPanelProps) => {
  const { bank, settings, credit, stats, reviews, canImport } = overview;
  const [tab, setTab] = useState<Tab>("stats");
  return (
    <main className={styles.page}>
      <header className={styles.head}>
        <a href="/" aria-label="الصفحة الرئيسية">
          <Art name="logo-line" className={styles.logo} />
        </a>
        <h1>إدارة الموقع</h1>
        <Button size="small" onClick={onExit}>
          اطلع
        </Button>
      </header>
      <Tabs label="أقسام الإدارة" tabs={TABS} current={tab} onChange={setTab} />
      {tab === "stats" && <StatsPanel stats={stats} />}
      {tab === "reviews" && <ReviewsPanel reviews={reviews} change={change} />}
      {tab === "segments" && <SegmentsPanel removed={bank.removed} change={change} />}
      {tab === "content" && <ContentPanel bank={bank} change={change} />}
      {tab === "images" && <ImagesPanel images={bank.images} change={change} />}
      {tab === "settings" && (
        <DefaultsPanel
          key={JSON.stringify(settings)}
          settings={settings}
          categories={quizCategories(bank.questions)}
          removed={bank.removed}
          change={change}
        />
      )}
      {tab === "settings" && <CreditPanel key={credit} credit={credit} change={change} />}
      {tab === "settings" && canImport && <ImportPanel change={change} />}
      <Credit version={<span>{VERSION}</span>} />
    </main>
  );
};
