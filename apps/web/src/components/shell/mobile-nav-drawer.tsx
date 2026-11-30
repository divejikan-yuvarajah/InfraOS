"use client";

import { XIcon } from "lucide-react";
import { Dialog } from "radix-ui";

import type { AuthLocale } from "@/lib/auth/types";
import type { ShellCopy } from "./shell-copy";
import { Sidebar } from "./sidebar";
import type { NavBadgeCounts } from "./sidebar-nav-group";

export function MobileNavDrawer({
  open,
  onOpenChange,
  pathname,
  locale,
  role,
  agencyDisplay,
  badgeCounts,
  onSignOut,
  loggingOut,
  copy,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  pathname: string;
  locale: AuthLocale;
  role: string;
  agencyDisplay: string;
  badgeCounts: NavBadgeCounts;
  onSignOut: () => void;
  loggingOut: boolean;
  copy: ShellCopy;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/35 lg:hidden" />
        <Dialog.Content
          aria-describedby={undefined}
          data-app-shell=""
          className="shell-sidebar fixed inset-y-0 left-0 z-50 w-[272px] max-w-[85vw] bg-(--shell-sidebar-bg) shadow-sm lg:hidden focus:outline-none"
        >
          <Dialog.Title className="sr-only">{copy.primaryNavLabel}</Dialog.Title>
          <div className="relative h-full">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label={copy.closeNav}
              className="absolute top-2 right-2 z-20 inline-flex size-11 items-center justify-center rounded-md text-(--shell-sidebar-text-muted) hover:bg-(--shell-sidebar-bg-hover) hover:text-(--shell-sidebar-text) transition-colors cursor-pointer"
            >
              <XIcon aria-hidden="true" className="size-5" />
            </button>

            <Sidebar
              pathname={pathname}
              locale={locale}
              role={role}
              agencyDisplay={agencyDisplay}
              badgeCounts={badgeCounts}
              collapsed={false}
              onNavigate={() => onOpenChange(false)}
              onSignOut={onSignOut}
              loggingOut={loggingOut}
              copy={copy}
            />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
