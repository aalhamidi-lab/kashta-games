import { AboutSegment } from "#web/mix/about-segment.tsx";
import { MixEditor } from "#web/mix/mix-editor.tsx";
import { MixForm } from "#web/mix/mix-form.tsx";
import { MIX_NAME } from "#web/mix/moods.ts";
import { useMix } from "#web/mix/use-mix.ts";
import { Sheet } from "#web/ui/sheet.tsx";

export const MixSheet = ({ onClose }: { onClose: () => void }) => {
  const mixing = useMix(onClose);
  const { draft, asked, ask } = mixing;
  return (
    <>
      <Sheet title={MIX_NAME} isForm onClose={onClose}>
        {draft === null ? <MixForm mixing={mixing} /> : <MixEditor mixing={mixing} segments={draft} />}
      </Sheet>
      {asked !== null && <AboutSegment key={asked} segment={asked} onClose={() => ask(null)} />}
    </>
  );
};
