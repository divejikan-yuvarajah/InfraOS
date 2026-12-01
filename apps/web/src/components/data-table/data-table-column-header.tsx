"use client";

import type { Column } from "@tanstack/react-table";
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

export function DataTableColumnHeader<TData>({
  column,
  title,
}: {
  column: Column<TData, unknown>;
  title: string;
}) {
  const sorted = column.getIsSorted();
  if (!column.getCanSort()) {
    return <span>{title}</span>;
  }
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="-ml-2 h-7 px-2 text-xs font-semibold text-text-secondary hover:text-text data-[sorted=true]:text-text"
      data-sorted={sorted ? "true" : "false"}
      onClick={() => {
        if (!sorted) column.toggleSorting(false);
        else if (sorted === "asc") column.toggleSorting(true);
        else column.clearSorting();
      }}
    >
      <span>{title}</span>
      {sorted === "asc" ? (
        <ArrowUpIcon aria-hidden="true" className="size-3.5 text-primary" />
      ) : sorted === "desc" ? (
        <ArrowDownIcon aria-hidden="true" className="size-3.5 text-primary" />
      ) : (
        <ArrowUpDownIcon aria-hidden="true" className="size-3.5 text-text-muted opacity-70" />
      )}
      <span className="sr-only">
        {sorted === "asc"
          ? ", sorted ascending"
          : sorted === "desc"
            ? ", sorted descending"
            : ", not sorted"}
      </span>
    </Button>
  );
}
