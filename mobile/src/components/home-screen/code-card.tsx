import { router } from "expo-router";
import { useState } from "react";

import { Card } from "@/components/ui/card";
import { InlineForm } from "@/components/ui/inline-form";
import { roomCodeFrom } from "@/utils/room-link";

export function CodeCard() {
  const [isWrong, setIsWrong] = useState(false);

  const enter = (typed: string) => {
    const code = roomCodeFrom(typed);
    setIsWrong(code === null);
    if (code !== null) router.push({ pathname: "/room/[code]", params: { code } });
    return Promise.resolve(code !== null);
  };

  return (
    <Card>
      <Card.Title>عندك رمز لعبة؟</Card.Title>
      <InlineForm
        placeholder="اكتب الرمز أو الصق الرابط"
        action="ادخل"
        autoCapitalize="characters"
        returnKeyType="go"
        error={isWrong ? "رمز اللعبة ٥ حروف وأرقام" : undefined}
        onSubmit={enter}
      />
    </Card>
  );
}
