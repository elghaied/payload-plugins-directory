import Link from "next/link";
import { Download, HeartPulse, Star } from "lucide-react";
import { formatDownloads, formatNumber } from "@/lib/formatters";
import { OfficialBadge } from "./Page";
import type { PluginSummary } from "@/lib/directory/types";

/** Compact entry for category pages, search and "similar". Sits in a two-column list, under a thin rule. `plugin.description` is the display tagline (plain text). */
export function PluginListCard({ plugin }: { plugin: PluginSummary }) {
  return (
    <Link
      href={`/plugins/${plugin.slug}`}
      className="group flex min-w-0 gap-4 border-t border-foreground/20 py-5"
    >
      <img src={plugin.ownerAvatar} alt="" className="h-11 w-11 shrink-0 rounded-full" loading="lazy" />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2">
          <span className="truncate text-lg font-semibold leading-tight tracking-tight capitalize underline-offset-4 group-hover:underline">{plugin.name}</span>
          {plugin.isOfficial && <OfficialBadge />}
        </p>
        <p className="mt-1 line-clamp-2 text-[0.9375rem] leading-snug text-muted-foreground">{plugin.description}</p>
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1"><HeartPulse className="h-3 w-3" aria-hidden="true" />{plugin.healthScore ?? 0}</span>
          {plugin.weeklyDownloads != null && (
            <span className="inline-flex items-center gap-1"><Download className="h-3 w-3" aria-hidden="true" />{formatDownloads(plugin.weeklyDownloads)}/wk</span>
          )}
          <span className="inline-flex items-center gap-1"><Star className="h-3 w-3" aria-hidden="true" />{formatNumber(plugin.stars)}</span>
          <span>{plugin.payloadMajors.map((m) => (m === "unknown" ? "v?" : `v${m}`)).join(" ")}</span>
        </p>
      </div>
    </Link>
  );
}
