"use client";

import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";

import { PageHeader } from "@/components/common/page-header";
import { getAiAdminCopy } from "@/lib/ai-admin/messages";
import { getAuthSnapshot, getServerAuthSnapshot, subscribeAuth } from "@/lib/auth/state";
import { useWorkspaceLocale } from "@/lib/i18n/workspace-locale";

import { AboutAi } from "./about-ai";
import "@/styles/ai-copilot.css";
import "@/styles/contractors.css";

export function AboutAiPageClient() {
  const [locale] = useWorkspaceLocale();
  const copy = getAiAdminCopy(locale);
  const auth = useSyncExternalStore(subscribeAuth, getAuthSnapshot, getServerAuthSnapshot);

  return (
    <main
      style={{
        maxWidth: "72rem",
        margin: "0 auto",
        padding: "1.5rem 1rem 3rem",
        display: "grid",
        gap: "1rem",
      }}
    >
      <PageHeader
        title={copy.about.title}
        description={copy.about.subtitle}
        actions={
          <Link
            href={auth.authenticated ? "/settings/ai" : "/"}
            className="type-label inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-border bg-surface px-3.5 py-2 text-text-secondary hover:bg-surface-muted"
          >
            <ArrowLeftIcon aria-hidden="true" className="size-4" />
            <span>{copy.about.backToWorkspace}</span>
          </Link>
        }
      />

      <AboutAi locale={locale} />
    </main>
  );
}

