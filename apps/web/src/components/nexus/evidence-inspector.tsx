"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangleIcon,
  CpuIcon,
  ExternalLinkIcon,
  FileTextIcon,
  Loader2Icon,
  LockIcon,
  XIcon,
} from "lucide-react";
import type { NexusSource } from "@infraos/shared-types";

import { ApiError } from "@/lib/api/client";
import { isSafeInternalLink } from "@/lib/copilot/view";
import { fetchChunkContext } from "@/lib/documents/ai/rag-api";
import type { ChunkContext } from "@/lib/documents/ai/rag-types";
import { fillNexusTemplate, type NexusMessages } from "@/lib/nexus/messages";

export function EvidenceInspector({
  sources,
  selectedN,
  onSelectN,
  onClose,
  copy,
  chunkFetcher = fetchChunkContext,
}: {
  sources: readonly NexusSource[];
  selectedN: number | null;
  onSelectN: (n: number) => void;
  onClose?: () => void;
  copy: NexusMessages;
  chunkFetcher?: (documentId: string, chunkId: string, signal?: AbortSignal) => Promise<ChunkContext>;
}) {
  const selected = selectedN !== null ? sources.find((s) => s.n === selectedN) ?? null : null;
  const activeChunkKey =
    selected?.type === "document_chunk" && selected.documentId && selected.chunkId
      ? `${selected.documentId}:${selected.chunkId}`
      : null;

  const [chunkResult, setChunkResult] = useState<{
    key: string;
    data: ChunkContext | null;
    errorStatus: number | null;
  } | null>(null);

  useEffect(() => {
    if (!activeChunkKey || !selected?.documentId || !selected.chunkId) return;

    const ac = new AbortController();
    chunkFetcher(selected.documentId, selected.chunkId, ac.signal)
      .then((res) => {
        if (!ac.signal.aborted) {
          setChunkResult({ key: activeChunkKey, data: res, errorStatus: null });
        }
      })
      .catch((err: unknown) => {
        if (ac.signal.aborted) return;
        const status = err instanceof ApiError ? err.status : 500;
        setChunkResult({ key: activeChunkKey, data: null, errorStatus: status });
      });

    return () => ac.abort();
  }, [activeChunkKey, selected?.documentId, selected?.chunkId, chunkFetcher]);

  const chunkLoading = Boolean(activeChunkKey && chunkResult?.key !== activeChunkKey);
  const chunkData = activeChunkKey && chunkResult?.key === activeChunkKey ? chunkResult.data : null;
  const chunkErrorStatus =
    activeChunkKey && chunkResult?.key === activeChunkKey ? chunkResult.errorStatus : null;

  const safeHref = selected?.link && isSafeInternalLink(selected.link) ? selected.link : null;

  return (
    <aside
      aria-label={copy.inspector.heading}
      className="flex flex-col rounded-xl border border-border bg-surface"
    >
      <header className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold text-text">{copy.inspector.heading}</h2>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.inspector.close}
            className="inline-flex size-7 items-center justify-center rounded-md border border-border bg-surface text-text-secondary hover:bg-surface-muted hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer"
          >
            <XIcon aria-hidden="true" className="size-3.5" />
          </button>
        ) : null}
      </header>

      <div className="space-y-4 p-4">
        {!selected ? (
          <p className="text-xs leading-relaxed text-text-muted">{copy.inspector.empty}</p>
        ) : (
          <div className="space-y-3 rounded-lg border border-border bg-surface-muted/30 p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center rounded border border-[var(--status-selected-border)] bg-[var(--status-selected-bg)] px-1.5 py-0.5 font-mono text-xs font-semibold text-text">
                  [{selected.n}]
                </span>
                <span className="text-xs font-semibold text-text-secondary">
                  {copy.inspector.sourceType[selected.type]}
                </span>
              </div>
              {selected.type === "engine" ? (
                <CpuIcon aria-hidden="true" className="size-4 text-text-muted" />
              ) : (
                <FileTextIcon aria-hidden="true" className="size-4 text-text-muted" />
              )}
            </div>

            <p className="text-sm font-semibold text-text">{selected.label}</p>

            <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
              <dt className="text-text-muted">{copy.inspector.agentLabel}</dt>
              <dd className="font-medium text-text">{copy.agents[selected.agent]}</dd>

              <dt className="text-text-muted">{copy.inspector.toolLabel}</dt>
              <dd className="font-medium text-text">
                {selected.tool in copy.tools
                  ? copy.tools[selected.tool as keyof typeof copy.tools]
                  : selected.tool}
              </dd>

              {selected.asOf ? (
                <>
                  <dt className="text-text-muted">{copy.inspector.asOfLabel}</dt>
                  <dd className="font-mono text-[11px] tabular-nums text-text">{selected.asOf}</dd>
                </>
              ) : null}
            </dl>

            {safeHref ? (
              <Link
                href={safeHref}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-semibold text-text-secondary hover:bg-surface-muted hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span>{copy.inspector.openRecord}</span>
                <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
              </Link>
            ) : null}

            {/* Document chunk passage preview via existing chunkContext endpoint */}
            {selected.type === "document_chunk" ? (
              <div className="space-y-2 border-t border-border pt-3">
                {chunkLoading ? (
                  <div className="flex items-center gap-2 text-xs text-text-muted">
                    <Loader2Icon aria-hidden="true" className="size-3.5 animate-spin" />
                    <span>{copy.inspector.loadingPassage}</span>
                  </div>
                ) : chunkErrorStatus === 403 ? (
                  <div className="flex items-start gap-2 rounded-md border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-2.5 text-xs text-[var(--status-warning-fg)]">
                    <LockIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                    <span>{copy.inspector.passageForbidden}</span>
                  </div>
                ) : chunkErrorStatus === 404 ? (
                  <div className="flex items-start gap-2 rounded-md border border-border bg-surface-muted p-2.5 text-xs text-text-secondary">
                    <AlertTriangleIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                    <span>{copy.inspector.passageNotFound}</span>
                  </div>
                ) : chunkErrorStatus !== null ? (
                  <div className="flex items-start gap-2 rounded-md border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-2.5 text-xs text-[var(--status-danger-fg)]">
                    <AlertTriangleIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                    <span>{copy.inspector.passageUnavailable}</span>
                  </div>
                ) : chunkData && chunkData.chunks.length > 0 ? (
                  <div className="space-y-2">
                    {chunkData.chunks.map((c) => (
                      <div
                        key={c.chunkId}
                        className={`rounded-md border p-2.5 text-xs leading-relaxed ${
                          c.isCited
                            ? "border-[var(--status-selected-border)] bg-[var(--status-selected-bg)] text-text"
                            : "border-border bg-surface text-text-secondary"
                        }`}
                      >
                        <div className="mb-1 flex flex-wrap items-center justify-between gap-1 text-[11px] text-text-muted">
                          {c.isCited ? (
                            <span className="font-semibold text-text">
                              {copy.inspector.citedPassageBadge}
                            </span>
                          ) : (
                            <span />
                          )}
                          {c.pageStart !== null ? (
                            <span className="font-mono tabular-nums">
                              {c.pageEnd && c.pageEnd !== c.pageStart
                                ? fillNexusTemplate(copy.inspector.pageRangeLabel, {
                                    start: c.pageStart,
                                    end: c.pageEnd,
                                  })
                                : fillNexusTemplate(copy.inspector.pageLabel, {
                                    start: c.pageStart,
                                  })}
                            </span>
                          ) : null}
                        </div>
                        <p className="whitespace-pre-wrap">{c.text}</p>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        )}

        {/* All cited sources list for quick keyboard navigation */}
        {sources.length > 0 ? (
          <div className="border-t border-border pt-3">
            <h3 className="mb-2 text-xs font-semibold text-text-secondary">
              {fillNexusTemplate(copy.inspector.allSourcesHeading, { count: sources.length })}
            </h3>
            <ul className="space-y-1">
              {sources.map((src) => {
                const active = src.n === selectedN;
                return (
                  <li key={src.n}>
                    <button
                      type="button"
                      onClick={() => onSelectN(src.n)}
                      aria-pressed={active}
                      className={`flex w-full items-center gap-2 rounded-md border px-2 py-1.5 text-left text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer ${
                        active
                          ? "border-[var(--status-selected-border)] bg-[var(--status-selected-bg)] text-text"
                          : "border-transparent bg-surface-muted/40 text-text-secondary hover:border-border hover:bg-surface-muted"
                      }`}
                    >
                      <span className="font-mono text-[11px] font-semibold tabular-nums">
                        [{src.n}]
                      </span>
                      <span className="min-w-0 flex-1 truncate">{src.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </div>
    </aside>
  );
}
