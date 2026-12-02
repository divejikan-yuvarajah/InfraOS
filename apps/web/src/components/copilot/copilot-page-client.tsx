"use client";

import Link from "next/link";
import { useEffect } from "react";
import {
  ArrowUpRightIcon,
  BookOpenIcon,
  MessageSquareIcon,
  SettingsIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from "lucide-react";

import { StaffWorkspaceShell } from "@/components/auth/staff-workspace-shell";
import { StatusBadge } from "@/components/common/status-badge";
import { useWorkspaceLocale } from "@/lib/i18n/workspace-locale";
import { getCopilotCopy } from "@/lib/copilot/messages";

import { useCopilot } from "./copilot-provider";
import "@/styles/ai-copilot.css";
import "@/styles/contractors.css";

/**
 * Full-page Atlas Intelligence Assistant entry sharing the single Copilot provider state.
 * Preserves authorized context scoping, honest citation boundaries, and human-review requirements.
 */
export function CopilotPageClient() {
  const [locale] = useWorkspaceLocale();
  const copy = getCopilotCopy(locale);
  const { open, openCopilot, openQuickFacts } = useCopilot();

  useEffect(() => {
    openCopilot();
  }, [openCopilot]);

  const examples = [
    copy.page.example1,
    copy.page.example2,
    copy.page.example3,
    copy.page.example4,
  ];

  return (
    <StaffWorkspaceShell
      title={copy.page.title}
      description={copy.page.subtitle}
      wide
      breadcrumbs={[{ label: "Workspace", href: "/dashboard" }, { label: copy.page.title }]}
      context={<StatusBadge variant="info" size="sm" label="Grounded · Human Review Required" />}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/ai/about"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-sm font-medium text-text-secondary hover:bg-surface-muted hover:text-text"
          >
            <BookOpenIcon aria-hidden="true" className="size-4" />
            <span>{copy.header.aboutLink}</span>
          </Link>
          <Link
            href="/settings/ai"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-sm font-medium text-text-secondary hover:bg-surface-muted hover:text-text"
          >
            <SettingsIcon aria-hidden="true" className="size-4" />
            <span>AI Settings</span>
          </Link>
          <button
            type="button"
            onClick={openCopilot}
            aria-pressed={open}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-md bg-primary px-3.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
          >
            <MessageSquareIcon aria-hidden="true" className="size-4" />
            <span>{copy.page.openButton}</span>
          </button>
        </div>
      }
    >
      <div data-slot="copilot-assistant-workspace" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section
          aria-labelledby="cop-page-ask"
          className="space-y-4 rounded-lg border border-border bg-surface p-5 lg:col-span-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <h2 id="cop-page-ask" className="inline-flex items-center gap-2 text-sm font-semibold text-text">
              <SparklesIcon aria-hidden="true" className="size-4 text-[var(--infra-orange-text)]" />
              <span>{copy.page.whatCanIAskTitle}</span>
            </h2>
            <button
              type="button"
              onClick={openQuickFacts}
              className="inline-flex min-h-9 items-center gap-1 rounded-md border border-border bg-background px-3 text-xs font-medium text-text-secondary hover:bg-surface-muted hover:text-text"
            >
              <span>{copy.page.quickFactsButton}</span>
              <ArrowUpRightIcon aria-hidden="true" className="size-3.5" />
            </button>
          </div>

          <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {examples.map((prompt) => (
              <li key={prompt}>
                <button
                  type="button"
                  onClick={openCopilot}
                  className="flex min-h-14 w-full items-center justify-between gap-3 rounded-lg border border-border bg-background/60 px-3.5 py-3 text-left text-sm text-text transition-colors hover:border-border-strong hover:bg-surface-muted"
                >
                  <span>{prompt}</span>
                  <ArrowUpRightIcon aria-hidden="true" className="size-4 shrink-0 text-text-muted" />
                </button>
              </li>
            ))}
          </ul>

          <p className="text-xs leading-relaxed text-text-secondary">{copy.page.scopeNote}</p>
        </section>

        <aside
          data-slot="copilot-trust-rail"
          aria-label="Citation and Governance Boundaries"
          className="space-y-3 rounded-lg border border-border bg-surface p-5 lg:col-span-4"
        >
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <ShieldCheckIcon aria-hidden="true" className="size-4 text-[var(--status-info-fg)]" />
            <h2 className="text-sm font-semibold text-text">Grounding & Governance</h2>
          </div>
          <ul className="space-y-2.5 text-xs leading-relaxed text-text-secondary">
            <li className="rounded-md border border-border bg-background/50 p-3">
              <strong className="block text-text">Authorized Scope Only</strong>
              Retrieval is strictly limited to your signed-in role and agency permissions.
            </li>
            <li className="rounded-md border border-border bg-background/50 p-3">
              <strong className="block text-text">Grounded Citations</strong>
              Source links open verified INFRAOS records. When no grounded source exists, Copilot states the limitation plainly.
            </li>
            <li className="rounded-md border border-border bg-background/50 p-3">
              <strong className="block text-text">Advisory Only</strong>
              Copilot never executes autonomous financial approvals, schedule changes, or official decisions.
            </li>
          </ul>
        </aside>
      </div>
    </StaffWorkspaceShell>
  );
}
