import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";

export type ChartStatus = "ready" | "loading" | "empty" | "unavailable" | "error";

/** Honest non-ready states for a chart. A missing series is never drawn as a flat zero line. */
export function ChartState({
  status,
  emptyText,
  unavailableText,
  loadingLabel,
  errorText,
  onRetry,
}: {
  status: Exclude<ChartStatus, "ready">;
  emptyText?: string;
  unavailableText?: string;
  loadingLabel?: string;
  errorText?: string;
  onRetry?: () => void;
}) {
  if (status === "loading") return <LoadingState variant="section" label={loadingLabel ?? "Loading chart"} />;
  if (status === "error") return <ErrorState title={errorText ?? "This chart could not be loaded."} onRetry={onRetry} />;
  if (status === "unavailable") {
    return <EmptyState variant="unavailable" title="Chart unavailable" description={unavailableText ?? "This data is not available."} />;
  }
  return <EmptyState variant="empty" title="No data to chart" description={emptyText ?? "There is nothing to plot yet."} />;
}
