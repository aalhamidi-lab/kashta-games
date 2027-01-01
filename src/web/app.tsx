import { lazy, Suspense } from "react";

import { HomePage } from "#web/home/home-page.tsx";
import { NewsPage } from "#web/news/news-page.tsx";
import { RoomPage } from "#web/room/room-page.tsx";
import { useRoute, type Route } from "#web/route.ts";
import { CrashGuard } from "#web/ui/crash-guard.tsx";
import { FullScreenIcon } from "#web/ui/full-screen-icon.tsx";
import { Loading } from "#web/ui/loading.tsx";
import { Message } from "#web/ui/message.tsx";
import { NoticeBox } from "#web/ui/notice.tsx";

const SoloPage = lazy(async () => ({ default: (await import("#web/solo/solo-page.tsx")).SoloPage }));
const TvPage = lazy(async () => ({ default: (await import("#web/tv/tv-page.tsx")).TvPage }));
const OwnerPage = lazy(async () => ({ default: (await import("#web/owner/owner-page.tsx")).OwnerPage }));

const pageFor = (route: Route) => {
  switch (route.page) {
    case "home":
      return <HomePage />;
    case "room":
      return <RoomPage key={route.code} code={route.code} doorKey={route.doorKey} />;
    case "solo":
      return <SoloPage />;
    case "tv":
      return <TvPage code={route.code} doorKey={route.doorKey} />;
    case "owner":
      return <OwnerPage />;
    case "news":
      return <NewsPage />;
    case "badCode":
      return <Message title="الرمز مو مضبوط" text="اطلب من المدير يرسل لك الرابط مرة ثانية." />;
  }
};

export const App = () => {
  const route = useRoute();
  return (
    <>
      <CrashGuard>
        <Suspense fallback={<Loading />}>{pageFor(route)}</Suspense>
      </CrashGuard>
      {route.page !== "tv" && <FullScreenIcon />}
      <NoticeBox />
    </>
  );
};
