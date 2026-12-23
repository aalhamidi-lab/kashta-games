import { Component, type ReactNode } from "react";

import { Message } from "#web/ui/message.tsx";

interface CrashGuardProps {
  children: ReactNode;
}

// why: only a class can catch what breaks while drawing, such as a page part that never arrived over a weak connection.
export class CrashGuard extends Component<CrashGuardProps, { hasCrashed: boolean }> {
  override readonly state = { hasCrashed: false };

  static readonly getDerivedStateFromError = () => ({ hasCrashed: true });

  override readonly render = () =>
    this.state.hasCrashed ? (
      <Message title="تعلّقت الصفحة" text="تأكد من النت وحدّث الصفحة، ومكانك في اللعبة محفوظ." canRetry />
    ) : (
      this.props.children
    );
}
