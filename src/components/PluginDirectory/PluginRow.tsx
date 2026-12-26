"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy } from "lucide-react";
import { OfficialBadge } from "@/components/Page";
import { Badge } from "@/components/ui/badge";
import type { PluginSummary } from "@/lib/directory/types";
import { formatDate, formatDownloads, formatNumber, formatRelativeTime, getHealthDisplay, versionColors } from "@/lib/formatters";
import { cn } from "@/lib/utils";

function CopyInstall({ packageName }: { packageName: string }) {
  const [copied, setCopied] = useState(false);
  const command = `npm i ${packageName}`;
  return (
    <button
      type="button"
      title="Copy the install command"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(command);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          // Clipboard not available or denied: the command stays readable.
        }
      }}
      className="inline-flex min-w-0 max-w-full cursor-pointer items-center gap-1.5 rounded py-1 font-mono text-xs text-foreground hover:underline hover:underline-offset-4"
    >
      {copied ? <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      <span className="truncate">{copied ? "Copied" : command}</span>
    </button>
  );
}

function Figure({ value, label, title }: { value: string; label: string; title?: string }) {
  return (
    <div className="flex items-baseline gap-1.5 md:block" title={title}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium tabular-nums md:text-base">{value}</dd>
    </div>
  );
}

type Props = {
  plugin: PluginSummary;
  onOwnerClick: (owner: string) => void;
  compareMode: boolean;
  isSelected: boolean;
  onToggleSelect: (slug: string) => void;
};

/** One plugin in the list. The figures sit in columns, so rows can be compared by eye. */
export function PluginRow({ plugin, onOwnerClick, compareMode, isSelected, onToggleSelect }: Props) {
  const health = getHealthDisplay(plugin);
  return (
    <li className={cn("grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 border-t border-foreground/20 py-5 md:grid-cols-[auto_minmax(0,1fr)_15rem] md:gap-x-6", isSelected && "bg-brand/20")}>
      {compareMode ? (
        <button
          type="button"
          role="checkbox"
          aria-checked={isSelected}
          aria-label={`Compare ${plugin.name}`}
          onClick={() => onToggleSelect(plugin.slug)}
          className={cn("flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border-2 border-foreground", isSelected && "bg-foreground text-background")}
        >
          {isSelected && <Check className="h-5 w-5" aria-hidden="true" />}
        </button>
      ) : (
        <img src={plugin.ownerAvatar} alt="" className="h-11 w-11 rounded-full" loading="lazy" />
      )}
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h3 className="min-w-0 text-lg font-semibold leading-tight tracking-tight capitalize">
            <Link href={`/plugins/${plugin.slug}`} className="underline-offset-4 [overflow-wrap:anywhere] hover:underline">{plugin.name}</Link>
          </h3>
          {plugin.isOfficial && <OfficialBadge />}
          {plugin.payloadMajors.map((v) => (
            <Badge key={v} variant="secondary" className={cn("px-1.5", versionColors[v])} title={v === "unknown" ? "Payload version unknown" : `Works with Payload ${v}`}>
              {v === "unknown" ? "v?" : `v${v}`}
            </Badge>
          ))}
        </div>
        <p className="mt-1 line-clamp-2 max-w-prose text-[0.9375rem] leading-snug text-muted-foreground">{plugin.description}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 text-xs text-muted-foreground">
          <button type="button" onClick={() => onOwnerClick(plugin.owner)} className="cursor-pointer py-1 underline-offset-4 hover:underline" title={`All plugins by ${plugin.owner}`}>
            by {plugin.owner}
          </button>
          <span className="inline-flex items-center gap-1.5" title={`Health score ${health.score} of 100`}>
            <span aria-hidden className={cn("h-2 w-2 rounded-full", health.color)} />
            {health.label}
          </span>
          {/* latestVersion is only stored when npm confirms the package belongs to this repository. */}
          {plugin.packageName && plugin.latestVersion && <CopyInstall packageName={plugin.packageName} />}
        </div>
      </div>
      <dl className="col-start-2 mt-2 flex flex-wrap gap-x-3 gap-y-1 md:col-start-3 md:mt-0 md:grid md:grid-cols-[4.25rem_3rem_minmax(0,1fr)] md:gap-x-3">
        <Figure value={plugin.weeklyDownloads ? formatDownloads(plugin.weeklyDownloads) : "–"} label="Downloads" title="npm downloads a week" />
        <Figure value={formatNumber(plugin.stars)} label="Stars" title="GitHub stars" />
        <Figure value={formatRelativeTime(plugin.lastUpdate)} label="Updated" title={`Updated ${formatDate(plugin.lastUpdate)}`} />
      </dl>
    </li>
  );
}
