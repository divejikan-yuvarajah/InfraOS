"use client";

import Link from "next/link";
import { useState } from "react";
import {
  BookOpenIcon,
  FileSearchIcon,
  MessageSquarePlusIcon,
  PanelRightCloseIcon,
  PanelRightOpenIcon,
  SettingsIcon,
  ShieldCheckIcon,
  SparklesIcon,
  Trash2Icon,
  ZapIcon,
} from "lucide-react";

import { StaffWorkspaceShell } from "@/components/auth/staff-workspace-shell";
import { StatusBadge } from "@/components/common/status-badge";
import { useWorkspaceLocale } from "@/lib/i18n/workspace-locale";
import { getCopilotCopy } from "@/lib/copilot/messages";

import { isSafeInternalLink } from "@/lib/copilot/view";
import { CopilotComposer } from "./copilot-composer";
import { DocumentQaTab } from "./document-qa-tab";
import { LimitBanner } from "./limit-banner";
import { MessageList } from "./message-list";
import { QuickFactsTab } from "./quick-facts-tab";
import { UnavailableState } from "./unavailable-state";
import { useCopilot } from "./copilot-provider";
import "@/styles/ai-copilot.css";
import "@/styles/contractors.css";

/**
 * Genuine Full-Page Atlas Intelligence Assistant workspace.
 * Reuses the single CopilotProvider conversation state (zero duplicate state or competing overlay drawer).
 */
export function CopilotPageClient() {
  const [locale] = useWorkspaceLocale();
  const copy = getCopilotCopy(locale);
  const { workspace } = useCopilot();
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [historyOpenMobile, setHistoryOpenMobile] = useState(false);

  const sources = (workspace?.turns ?? []).flatMap((t) =>
    (t.sources ?? []).map((src, idx) => ({
      key: `${t.id}-${src.n}-${idx}`,
      label: src.label,
      href: isSafeInternalLink(src.link) ? src.link : null,
      type: src.type,
    })),
  );

  const isUnavailable = Boolean(
    workspace &&
      (workspace.featureStatus === "unavailable" ||
        workspace.featureStatus === "disabled" ||
        workspace.notConfigured),
  );

  const unavailableMode: "unavailable" | "disabled" | "notConfigured" | "forbidden" =
    workspace?.notConfigured
      ? "notConfigured"
      : workspace?.featureStatus === "disabled"
        ? "disabled"
        : "unavailable";

  return (
    <StaffWorkspaceShell
      title={copy.page.title}
      description={copy.page.subtitle}
      wide
      breadcrumbs={[{ label: copy.page.title }]}
      context={
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge variant="info" size="sm" label="Grounded · Human Review Required" />
          {workspace ? (
            <StatusBadge
              variant={isUnavailable ? "warning" : "success"}
              size="sm"
              label={isUnavailable ? "AI Service Unavailable" : "Provider Connected"}
            />
          ) : null}
        </div>
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/ai/about"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-semibold text-text-secondary hover:bg-surface-muted hover:text-text"
          >
            <BookOpenIcon aria-hidden="true" className="size-3.5" />
            <span>{copy.header.aboutLink}</span>
          </Link>
          <Link
            href="/settings/ai"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-semibold text-text-secondary hover:bg-surface-muted hover:text-text"
          >
            <SettingsIcon aria-hidden="true" className="size-3.5" />
            <span>AI Settings</span>
          </Link>
          <button
            type="button"
            onClick={() => setInspectorOpen((v) => !v)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-semibold text-text-secondary hover:bg-surface-muted hover:text-text cursor-pointer"
          >
            {inspectorOpen ? (
              <PanelRightCloseIcon aria-hidden="true" className="size-3.5" />
            ) : (
              <PanelRightOpenIcon aria-hidden="true" className="size-3.5" />
            )}
            <span>{inspectorOpen ? "Hide Inspector" : "Show Inspector"}</span>
          </button>
        </div>
      }
    >
      {!workspace ? (
        <div className="rounded-xl border border-border bg-surface p-6 text-sm text-text-secondary">
          Sign in with an authorized staff role to access the Atlas Intelligence Assistant.
        </div>
      ) : (
        <div
          data-slot="copilot-full-workspace"
          className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start"
        >
          {/* REGION 1: Conversation History Rail */}
          <aside
            aria-label="Conversation history"
            className={`rounded-xl border border-border bg-surface p-3.5 space-y-3 lg:col-span-3 ${
              historyOpenMobile ? "block" : "hidden lg:block"
            }`}
          >
            <button
              type="button"
              onClick={() => {
                workspace.onNewChat();
                setHistoryOpenMobile(false);
              }}
              className="flex w-full min-h-10 items-center justify-center gap-2 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 cursor-pointer"
            >
              <MessageSquarePlusIcon aria-hidden="true" className="size-4" />
              <span>New Conversation</span>
            </button>

            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                Recent Threads ({workspace.threads.length})
              </span>
              <button
                type="button"
                onClick={workspace.onRefreshThreads}
                className="text-[11px] font-medium text-link hover:underline cursor-pointer"
              >
                Refresh
              </button>
            </div>

            {workspace.threadsLoading ? (
              <p className="px-1 text-xs text-text-muted">Loading threads…</p>
            ) : workspace.threads.length === 0 ? (
              <p className="px-1 text-xs text-text-muted">
                No saved conversations yet. Ask a grounded question to begin.
              </p>
            ) : (
              <ul className="space-y-1 max-h-[420px] overflow-y-auto">
                {workspace.threads.map((th) => {
                  const active = workspace.activeThreadId === th.threadId;
                  return (
                    <li key={th.threadId} className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => workspace.onSelectThread(th.threadId)}
                        className={
                          active
                            ? "flex-1 min-w-0 truncate rounded-md border border-primary/40 bg-surface-muted px-2.5 py-2 text-left text-xs font-semibold text-text cursor-pointer"
                            : "flex-1 min-w-0 truncate rounded-md px-2.5 py-2 text-left text-xs text-text-secondary hover:bg-surface-muted hover:text-text cursor-pointer"
                        }
                      >
                        {th.title || "Untitled conversation"}
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete conversation ${th.title || th.threadId}`}
                        onClick={() => workspace.onDeleteThread(th.threadId)}
                        className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-text-muted hover:bg-status-danger-bg hover:text-status-danger-fg cursor-pointer"
                      >
                        <Trash2Icon aria-hidden="true" className="size-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>

          {/* REGION 2: Main Conversational Canvas */}
          <section
            aria-label="Copilot conversation"
            className={`rounded-xl border border-border bg-surface flex flex-col min-h-[560px] overflow-hidden ${
              inspectorOpen ? "lg:col-span-6" : "lg:col-span-9"
            }`}
          >
            {/* Mode Tabs & Context Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5 bg-[var(--surface-secondary,var(--surface-muted))]">
              <div className="flex items-center gap-1" role="tablist" aria-label="Copilot modes">
                <button
                  type="button"
                  onClick={() => setHistoryOpenMobile((v) => !v)}
                  className="lg:hidden inline-flex min-h-8 items-center gap-1 rounded-md border border-border bg-surface px-2.5 text-xs font-semibold text-text-secondary hover:text-text cursor-pointer mr-1"
                >
                  <span>{historyOpenMobile ? "Hide Threads" : `Threads (${workspace.threads.length})`}</span>
                </button>
                {(
                  [
                    ["chat", "Conversation", SparklesIcon],
                    ["quickFacts", "Quick Facts", ZapIcon],
                    ["documents", "Doc Q&A", FileSearchIcon],
                  ] as const
                ).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={workspace.tab === id}
                    onClick={() => workspace.onTabChange(id)}
                    className={
                      workspace.tab === id
                        ? "inline-flex min-h-8 items-center gap-1.5 rounded-md bg-surface px-3 text-xs font-semibold text-text border border-border cursor-pointer"
                        : "inline-flex min-h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium text-text-secondary hover:text-text cursor-pointer"
                    }
                  >
                    <Icon aria-hidden="true" className="size-3.5" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  role="switch"
                  aria-checked={workspace.includeContext}
                  onClick={workspace.onToggleContext}
                  className="inline-flex min-h-7 items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 text-[11px] font-medium text-text-secondary hover:text-text cursor-pointer"
                >
                  <span
                    className={`size-1.5 rounded-full ${
                      workspace.includeContext ? "bg-[var(--analytical-emerald,#168568)]" : "bg-text-muted"
                    }`}
                  />
                  <span>{workspace.includeContext ? "Context On" : "Context Off"}</span>
                </button>
                <span className="text-[11px] font-mono text-text-muted">
                  Scope: {workspace.pageContext.type === "OTHER" ? "General" : workspace.pageContext.type}
                </span>
              </div>
            </div>

            {workspace.errorMessage && !isUnavailable && !workspace.rateLimitUntilMs && !workspace.budgetResetAt ? (
              <div className="px-4 pt-3">
                <LimitBanner
                  kind="unavailable"
                  locale={locale}
                  messageOverride={workspace.errorMessage}
                  action={
                    <button
                      type="button"
                      className="ctr-btn"
                      style={{ minHeight: "2rem", padding: "0.2rem 0.6rem" }}
                      onClick={() => workspace.onTabChange("quickFacts")}
                    >
                      {copy.composer.switchToQuickFacts}
                    </button>
                  }
                />
              </div>
            ) : null}

            {/* Main Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {workspace.tab === "quickFacts" ? (
                <QuickFactsTab
                  epoch={workspace.epoch}
                  userId={workspace.userId}
                  pageContext={workspace.pageContext}
                  includeContext={workspace.includeContext}
                  aiDownOrDisabled={isUnavailable}
                  copy={copy}
                  locale={locale}
                  onNavigate={workspace.onNavigate}
                />
              ) : workspace.tab === "documents" ? (
                <DocumentQaTab locale={locale} onNavigate={workspace.onNavigate} />
              ) : (
                <>
                  {isUnavailable && workspace.turns.length === 0 ? (
                    <UnavailableState
                      mode={unavailableMode}
                      copy={copy}
                      onOpenQuickFacts={() => workspace.onTabChange("quickFacts")}
                    />
                  ) : null}
                  <MessageList
                    turns={workspace.turns}
                    suggestions={workspace.suggestions}
                    suggestionsLoading={workspace.suggestionsLoading}
                    disabled={
                      isUnavailable ||
                      workspace.busy ||
                      Boolean(workspace.rateLimitUntilMs) ||
                      Boolean(workspace.budgetResetAt)
                    }
                    busy={workspace.busy}
                    startedAtMs={workspace.startedAtMs}
                    cancelling={workspace.cancelling}
                    pollTimedOut={workspace.pollTimedOut}
                    copy={copy}
                    locale={locale}
                    onSelectPrompt={(prompt) => workspace.onSend(prompt)}
                    onCancel={workspace.onCancel}
                    onRefreshTurn={workspace.onRefreshTurn}
                    onRetry={workspace.onRetry}
                    onFollowUp={workspace.onFollowUp}
                    onNavigate={workspace.onNavigate}
                  />
                </>
              )}
            </div>

            {/* Composer */}
            {workspace.tab === "chat" ? (
              <div className="border-t border-border p-3 bg-surface">
                <CopilotComposer
                  value={workspace.draft}
                  maxLength={workspace.maxLength}
                  featureStatus={workspace.featureStatus}
                  notConfigured={workspace.notConfigured}
                  busy={workspace.busy}
                  rateLimitUntilMs={workspace.rateLimitUntilMs}
                  budgetResetAt={workspace.budgetResetAt}
                  copy={copy}
                  locale={locale}
                  onChange={workspace.onDraftChange}
                  onSend={() => workspace.onSend()}
                  onCancel={workspace.onCancel}
                  onOpenQuickFacts={() => workspace.onTabChange("quickFacts")}
                  focusTrigger={workspace.focusTrigger}
                />
              </div>
            ) : null}
          </section>

          {/* REGION 3: Collapsible Citation & Governance Inspector */}
          {inspectorOpen ? (
            <aside
              data-slot="copilot-trust-rail"
              aria-label="Evidence citations and governance boundaries"
              className="space-y-3 rounded-xl border border-border bg-surface p-4 lg:col-span-3"
            >
              <div className="flex items-center justify-between gap-2 border-b border-border pb-2.5">
                <div className="flex items-center gap-2">
                  <ShieldCheckIcon aria-hidden="true" className="size-4 text-[var(--analytical-blue,#2563a6)]" />
                  <h2 className="text-sm font-semibold text-text">Citations &amp; Grounding</h2>
                </div>
                <span className="rounded-full border border-border bg-[var(--surface-secondary,var(--surface-muted))] px-2 py-0.5 font-mono text-[11px] font-semibold text-text-secondary">
                  {sources.length}
                </span>
              </div>

              {sources.length > 0 ? (
                <ul className="space-y-2">
                  {sources.slice(0, 8).map((s) => (
                    <li key={s.key} className="rounded-md border border-border bg-[var(--surface-secondary,var(--background))] p-2.5 text-xs">
                      <div className="font-mono text-[10px] uppercase text-text-muted">{s.type}</div>
                      {s.href ? (
                        <Link
                          href={s.href}
                          onClick={workspace.onNavigate}
                          className="font-semibold text-link hover:underline break-words"
                        >
                          {s.label}
                        </Link>
                      ) : (
                        <span className="font-semibold text-text break-words">{s.label}</span>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-text-muted">
                  Grounded source citations from assistant responses will appear here for direct record verification.
                </p>
              )}

              <ul className="space-y-2 pt-2 border-t border-border text-xs leading-relaxed text-text-secondary">
                <li className="rounded-md border border-border bg-background/50 p-2.5">
                  <strong className="block text-text">Authorized Scope Only</strong>
                  Retrieval is enforced server-side to your signed-in role and agency.
                </li>
                <li className="rounded-md border border-border bg-background/50 p-2.5">
                  <strong className="block text-text">Advisory Only</strong>
                  Never executes autonomous approvals, payments, or schedule mutations.
                </li>
              </ul>
            </aside>
          ) : null}
        </div>
      )}
    </StaffWorkspaceShell>
  );
}
