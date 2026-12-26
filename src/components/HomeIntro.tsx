import type { ReactNode } from "react";
import { WIDE } from "./Page";
import { cn } from "@/lib/utils";

/** What sits under the Plugins/Templates headline: what this is, the search box, and the newest article beside them. */
export function HomeIntro({ title, search, children, banner }: { title: ReactNode; search: ReactNode; children?: ReactNode; banner?: ReactNode }) {
  return (
    <div className={cn(WIDE, "mt-5 grid gap-x-12 gap-y-8 sm:mt-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]")}>
      <div className="min-w-0">
        <h1 className="max-w-xl text-pretty text-lg text-muted-foreground sm:text-xl">{title}</h1>
        <div className="mt-6">{search}</div>
        {children}
      </div>
      {banner}
    </div>
  );
}

export const SEARCH_INPUT = "h-14 rounded-lg border-2 border-foreground bg-card pl-12 pr-4 text-base md:text-lg";
export const SEARCH_ICON = "pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2";
