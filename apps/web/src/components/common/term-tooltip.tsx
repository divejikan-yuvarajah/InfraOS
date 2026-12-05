"use client";

import { HelpCircleIcon } from "lucide-react";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function TermTooltip({
  term,
  explanation,
}: {
  term: string;
  explanation: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={`Explain ${term}`}
          className="inline-flex min-h-6 min-w-6 items-center justify-center rounded-full text-text-muted hover:bg-surface-muted hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring align-middle ml-1 cursor-help"
        >
          <HelpCircleIcon className="size-4" aria-hidden="true" />
        </button>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs text-sm leading-relaxed">
        <p className="font-semibold">{term}</p>
        <p className="mt-0.5 text-xs opacity-90">{explanation}</p>
      </TooltipContent>
    </Tooltip>
  );
}
