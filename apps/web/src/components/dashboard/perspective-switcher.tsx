"use client";

import { ROLE_LABELS } from "@/components/auth/workspace-nav";
import {
  perspectiveIdsFor,
  roleDefaultView,
  type CommandViewMode,
  type EffectiveView,
} from "@/lib/projects/dashboard-perspectives";
import { cn } from "cn";

function perspectiveLabel(id: EffectiveView): string {
  return id === "CIVIC_COMMAND" ? "Overview" : (ROLE_LABELS[id] ?? id);
}

/** Plain-language dashboard perspective switcher. Which perspectives a role may open is decided by perspectiveIdsFor and is unchanged. */
export function PerspectiveSwitcher({
  userRole,
  effectiveView,
  onSelectView,
}: {
  userRole: string;
  effectiveView: EffectiveView;
  onSelectView: (mode: CommandViewMode) => void;
}) {
  const options = perspectiveIdsFor(userRole);
  const own = roleDefaultView(userRole);
  const previewing = effectiveView !== own;

  if (options.length < 2 && !previewing) return null;

  return (
    <div className="mb-4 flex flex-col gap-2 border-b border-border pb-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex shrink-0 flex-wrap items-center gap-2 text-xs text-text-secondary">
        <span>
          Signed in as{" "}
          <strong className="font-semibold text-text">{ROLE_LABELS[userRole] ?? userRole}</strong>
        </span>
        {previewing ? (
          <span role="status" className="inline-flex items-center gap-2 text-status-warning-fg">
            Viewing perspective: {perspectiveLabel(effectiveView)}
            <button
              type="button"
              onClick={() => onSelectView(own)}
              className="min-h-11 rounded-sm px-1 font-medium underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-0"
            >
              Reset
            </button>
          </span>
        ) : null}
      </div>

      <div
        role="group"
        aria-label="Dashboard perspective"
        className="flex flex-wrap items-center gap-1"
      >
        {options.map((id) => {
          const active = effectiveView === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => onSelectView(id)}
              className={cn(
                "min-h-11 rounded-md border px-2.5 text-xs transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-8 cursor-pointer",
                active
                  ? "border-primary bg-surface-muted font-semibold text-text"
                  : "border-border bg-surface text-text-secondary hover:bg-surface-muted hover:text-text",
              )}
            >
              {perspectiveLabel(id)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
