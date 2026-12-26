import Link from "next/link";
import { OfficialBadge } from "@/components/Page";
import { Badge } from "@/components/ui/badge";
import type { SiteTemplateResult } from "@/lib/search/present";
import { stackLabel } from "@/lib/templates/stack";

/** Compact card for template search hits: name, display tagline (plain text), Official badge and stack. No image. */
export function TemplateMiniCard({ template }: { template: SiteTemplateResult }) {
  return (
    <Link
      href={`/templates/${template.slug}`}
      className="group flex min-w-0 flex-col gap-1.5 border-t border-foreground/20 py-5"
    >
      <div className="flex min-w-0 items-center gap-2">
        <p className="min-w-0 truncate text-lg font-semibold leading-tight tracking-tight underline-offset-4 group-hover:underline">{template.name}</p>
        {template.isOfficial && (
          <OfficialBadge />
        )}
      </div>
      {template.tagline && <p className="line-clamp-2 text-[0.9375rem] leading-snug text-muted-foreground">{template.tagline}</p>}
      <div className="mt-auto pt-1">
        <Badge variant="outline">{stackLabel(template.stack)}</Badge>
      </div>
    </Link>
  );
}
