"use client";

import Link from "next/link";
import { useMemo, useState, type KeyboardEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams, useRouter } from "next/navigation";
import { ArrowRightIcon, ShieldCheckIcon } from "lucide-react";

import { StaffWorkspaceShell } from "@/components/auth/staff-workspace-shell";
import { FilterBar } from "@/components/common/filter-bar";
import { IntelligenceInboxNav } from "@/components/common/intelligence-inbox-nav";
import { fetchGlobalSearch, type GlobalSearchResultItem } from "@/lib/search/api";

const KIND_OPTIONS = [
  { value: "", label: "All categories" },
  { value: "PROJECT", label: "Projects" },
  { value: "ISSUE", label: "Citizen Issues" },
  { value: "CONTRACTOR", label: "Contractors" },
  { value: "DOCUMENT", label: "Documents" },
  { value: "ASSET", label: "Assets" },
];

const GROUP_LABELS: Record<string, string> = {
  PROJECT: "Projects",
  ISSUE: "Citizen Issues",
  CONTRACTOR: "Contractors",
  DOCUMENT: "Documents",
  ASSET: "Infrastructure Assets",
};

export default function GlobalSearchPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialQ = searchParams.get("q") ?? "";
  const [q, setQ] = useState(initialQ);
  const [kind, setKind] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const trimmed = q.trim();
  const searchQuery = useQuery({
    queryKey: ["global-search", trimmed],
    queryFn: () => fetchGlobalSearch(trimmed, 15),
    enabled: trimmed.length >= 2,
  });

  const allItems: GlobalSearchResultItem[] = useMemo(
    () =>
      searchQuery.data
        ? [
            ...searchQuery.data.projects,
            ...searchQuery.data.issues,
            ...searchQuery.data.contractors,
            ...searchQuery.data.documents,
            ...searchQuery.data.assets,
          ].filter((item) => !kind || item.kind === kind)
        : [],
    [searchQuery.data, kind],
  );

  const grouped = useMemo(() => {
    const map = new Map<string, GlobalSearchResultItem[]>();
    for (const item of allItems) {
      const list = map.get(item.kind) ?? [];
      list.push(item);
      map.set(item.kind, list);
    }
    return Array.from(map.entries());
  }, [allItems]);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (allItems.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % allItems.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + allItems.length) % allItems.length);
    } else if (e.key === "Enter") {
      const target = allItems[activeIndex];
      if (target) {
        e.preventDefault();
        router.push(target.href);
      }
    }
  };

  return (
    <StaffWorkspaceShell
      title="Universal Search"
      subtitle="Search authorized records across projects, citizen issues, contractors, documents, and assets."
      wide
    >
      <div
        className="mx-auto max-w-[1440px] space-y-5 pb-12"
        onKeyDown={handleKeyDown}
        data-slot="universal-search-workspace"
      >
        <IntelligenceInboxNav active="search" />

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-muted/60 px-4 py-2.5 text-xs text-text-secondary">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheckIcon className="size-4 text-primary" aria-hidden="true" />
            <span>Results are strictly scoped to your authenticated role and agency permissions.</span>
          </span>
          <span className="font-mono text-[11px] text-text-muted">
            Keyboard: ↑ / ↓ to navigate · Enter to open
          </span>
        </div>

        <FilterBar
          q={q}
          onQChange={(val: string) => {
            setQ(val);
            setActiveIndex(0);
            const next = new URLSearchParams();
            if (val.trim()) next.set("q", val.trim());
            router.replace(next.toString() ? `/search?${next.toString()}` : "/search", { scroll: false });
          }}
          searchPlaceholder="Enter at least 2 characters (title, code, district)..."
          selects={[
            {
              key: "kind",
              label: "Category",
              value: kind,
              options: KIND_OPTIONS,
              onChange: (v) => {
                setKind(v);
                setActiveIndex(0);
              },
            },
          ]}
          hasActiveFilters={Boolean(q.trim() || kind)}
          onReset={() => {
            setQ("");
            setKind("");
            setActiveIndex(0);
            router.replace("/search", { scroll: false });
          }}
        />

        {trimmed.length < 2 ? (
          <div className="rounded-lg border border-border bg-surface p-8 text-center text-sm text-text-secondary">
            Type at least 2 characters to search across your authorized workspace records.
          </div>
        ) : searchQuery.isLoading ? (
          <div className="h-40 animate-pulse rounded-lg border border-border bg-surface p-6" />
        ) : allItems.length === 0 ? (
          <div className="rounded-lg border border-border bg-surface p-8 text-center text-sm text-text-secondary">
            No matching records found for &ldquo;{trimmed}&rdquo;.
          </div>
        ) : (
          <div className="space-y-4">
            {grouped.map(([groupKey, groupItems]) => (
              <section
                key={groupKey}
                aria-label={GROUP_LABELS[groupKey] ?? groupKey}
                className="overflow-hidden rounded-lg border border-border bg-surface"
              >
                <header className="flex items-center justify-between border-b border-border bg-surface-muted/60 px-4 py-2">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
                    {GROUP_LABELS[groupKey] ?? groupKey}
                  </h2>
                  <span className="rounded-full bg-surface px-2 py-0.5 font-mono text-xs font-semibold text-text">
                    {groupItems.length}
                  </span>
                </header>
                <div className="divide-y divide-border">
                  {groupItems.map((item) => {
                    const flatIdx = allItems.indexOf(item);
                    const isFocused = flatIdx === activeIndex;
                    return (
                      <Link
                        key={`${item.kind}:${item.id}`}
                        href={item.href}
                        onMouseEnter={() => setActiveIndex(flatIdx)}
                        className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors ${
                          isFocused ? "bg-primary/5" : "hover:bg-surface-muted/50"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded border border-border bg-surface-muted px-2 py-0.5 font-mono text-[11px] font-semibold text-text-secondary">
                              {item.kind}
                            </span>
                            <span className="text-sm font-semibold text-text">{item.title}</span>
                          </div>
                          {item.subtitle ? (
                            <p className="mt-0.5 text-xs text-text-secondary">{item.subtitle}</p>
                          ) : null}
                        </div>
                        <div className="flex items-center gap-2">
                          {item.status ? (
                            <span className="rounded-full border border-border bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-text-secondary">
                              {item.status}
                            </span>
                          ) : null}
                          <ArrowRightIcon className="size-4 text-text-muted" aria-hidden="true" />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </StaffWorkspaceShell>
  );
}
