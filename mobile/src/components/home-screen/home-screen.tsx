import { CodeCard } from "@/components/home-screen/code-card";
import { Hero } from "@/components/home-screen/hero";
import { HowToCard } from "@/components/home-screen/how-to-card";
import { NewRoomCard } from "@/components/home-screen/new-room-card";
import { SoloCard } from "@/components/home-screen/solo-card";
import { Screen } from "@/components/ui/screen";

export function HomeScreen() {
  return (
    <Screen>
      <Screen.Scroll>
        <Hero />
        <NewRoomCard />
        <CodeCard />
        <SoloCard />
        <HowToCard />
      </Screen.Scroll>
    </Screen>
  );
}
