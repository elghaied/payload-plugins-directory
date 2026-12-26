import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The one content width of the site. */
export const WIDE = "mx-auto w-full max-w-7xl px-4 sm:px-6";

export const CODE = "rounded bg-secondary px-1.5 py-0.5 font-mono text-[0.9em]";
export const TEXT_LINK = "underline underline-offset-4 decoration-foreground/40 hover:decoration-foreground";
/** A rounded link that narrows a list: subcategories, tags, popular searches. */
export const CHIP = "inline-flex max-w-full items-center gap-1.5 rounded-full border border-foreground/25 px-3 py-1 text-sm transition-colors hover:border-foreground";

export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn(WIDE, "min-h-[70vh] pb-20 pt-8 sm:pb-28 sm:pt-14", className)}>{children}</div>;
}

export function PageHeader({ title, intro, children }: { title: ReactNode; intro?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-10 sm:mb-16">
      <h1 className="title-lg -ml-[0.04em]">{title}</h1>
      {intro && <p className="mt-4 max-w-2xl text-pretty text-lg text-muted-foreground sm:mt-5 sm:text-xl">{intro}</p>}
      {children}
    </header>
  );
}

type BlockProps = { id?: string; title: ReactNode; intro?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string; split?: boolean };

/** A section under a thick rule. `split` puts the title beside the content on wide screens; `aside` sits at the end of the title row. */
export function Block({ id, title, intro, aside, children, className, split }: BlockProps) {
  const headingId = id ? `${id}-heading` : undefined;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cn("min-w-0 scroll-mt-20 border-t-2 border-foreground pt-4", split && "grid gap-x-10 gap-y-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]", className)}
    >
      <div className={split ? "" : "mb-6"}>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h2 id={headingId} className="title-md">{title}</h2>
          {aside}
        </div>
        {intro && <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{intro}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export function OfficialBadge({ className }: { className?: string }) {
  return <span className={cn("shrink-0 rounded-md border border-foreground px-1.5 py-0.5 text-xs font-medium leading-none", className)}>Official</span>;
}
