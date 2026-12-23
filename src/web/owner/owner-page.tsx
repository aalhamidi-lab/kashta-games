import { OwnerPanel } from "#web/owner/owner-panel.tsx";
import { PinForm } from "#web/owner/pin-form.tsx";
import { useOwner } from "#web/owner/use-owner.ts";
import { Loading } from "#web/ui/loading.tsx";
import { Message } from "#web/ui/message.tsx";

export const OwnerPage = () => {
  const { door, overview, enter, exit, change } = useOwner();
  if (overview !== null) return <OwnerPanel overview={overview} change={change} onExit={() => void exit()} />;
  switch (door) {
    case "opening":
    case "open":
      return <Loading />;
    case "locked":
      return <PinForm onEnter={enter} />;
    case "noPin":
      return (
        <Message
          title="باقي الرمز"
          text="ما انحط رمز لصفحة الإدارة. ضفه في إعدادات الموقع على Cloudflare باسم ADMIN_PIN، وبعدها افتح الصفحة من جديد."
          canRetry
        />
      );
    case "broken":
      return <Message title="ما فتحت الصفحة" text="تأكد من النت وجرّب مرة ثانية." canRetry />;
  }
};
