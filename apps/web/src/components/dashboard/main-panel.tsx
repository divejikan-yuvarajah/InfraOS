import type { ReactNode } from "react";

import { Section } from "@/components/common/section";

/** Titled slot for the one main chart or map preview. Renders an honest unavailable text instead of an empty frame. */
export function MainPanel({
  title,
  description,
  unavailableText,
  children,
}: {
  title: string;
  description?: string;
  unavailableText?: string;
  children?: ReactNode;
}) {
  return (
    <Section title={title} description={description}>
      {unavailableText ? (
        <p role="status" className="rounded-lg border border-border bg-surface p-4 text-sm text-text-secondary">
          {unavailableText}
        </p>
      ) : (
        <div className="rounded-lg border border-border bg-surface p-4">{children}</div>
      )}
    </Section>
  );
}
