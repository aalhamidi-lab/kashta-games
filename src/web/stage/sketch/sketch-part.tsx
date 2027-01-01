import type { SketchView } from "#game/index.ts";
import { PassPhone } from "#web/stage/party/pass-phone.tsx";
import { TurnCard } from "#web/stage/party/turn-card.tsx";
import { SketchBoard } from "#web/stage/sketch/sketch-board.tsx";
import { SketchShown } from "#web/stage/sketch/sketch-shown.tsx";
import { SketchWatch } from "#web/stage/sketch/sketch-watch.tsx";
import { useSketch } from "#web/stage/sketch/use-sketch.ts";

export const SketchPart = ({ sketch }: { sketch: SketchView }) => {
  const { start, take } = useSketch(sketch);
  if (sketch.step === "ready") {
    return (
      <TurnCard
        stage={sketch}
        person={sketch.artist}
        own="دورك ترسم!"
        others="الرسم عند"
        hint="تطلع كلمة للرسام لحاله، ويرسمها بدون حروف ولا أرقام"
        onStart={start}
      />
    );
  }
  if (sketch.step === "shown") return <SketchShown sketch={sketch} />;
  if (sketch.mustHandOver) {
    return <PassPhone person={sketch.artist} hint="الرسم يكمل من هذا الجوال" onReady={take} />;
  }
  return sketch.isDrawing ? <SketchBoard key={sketch.no} sketch={sketch} /> : <SketchWatch sketch={sketch} />;
};
