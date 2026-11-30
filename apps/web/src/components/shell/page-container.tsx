import type { ReactNode } from "react";
import { cn } from "cn";

export function PageContainer({
  children,
  wide = false,
  className,
}: {
  children: ReactNode;
  wide?: boolean;
  className?: string;
}) {
  return (
    <div
      data-slot="page-container"
      className={cn(
        "mx-auto w-full px-4 py-6 sm:px-6 lg:px-8",
        wide ? "max-w-[1600px]" : "max-w-[1440px]",
        className,
      )}
    >
      {children}
    </div>
  );
}
