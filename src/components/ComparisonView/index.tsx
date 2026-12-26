"use client";

import { Badge } from "@/components/ui/badge";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import type { PluginSummary as Plugin } from "@/lib/directory/types";
import {
  versionColors,
  formatRelativeTimeShort,
  formatNumber,
  formatDownloads,
  formatSize,
  getHealthDisplay,
} from "@/lib/formatters";
import { pluginCreatedOn } from "@/lib/trends/additions";

interface ComparisonViewProps {
  open: boolean;
  plugins: Plugin[];
  onRemove: (id: string) => void;
  onClose: () => void;
}

type ComparisonRow = {
  label: string;
  render: (plugin: Plugin, isBest: boolean) => React.ReactNode;
  getBest: (plugins: Plugin[]) => Set<string>;
};

export function ComparisonView({ open, plugins, onRemove, onClose }: ComparisonViewProps) {
  const rows: ComparisonRow[] = [
    {
      label: "Stars",
      render: (p, best) => (
        <span className={best ? "text-foreground font-bold" : "text-muted-foreground"}>
          {formatNumber(p.stars)}
        </span>
      ),
      getBest: (ps) => {
        const max = Math.max(...ps.map((p) => p.stars));
        return new Set(ps.filter((p) => p.stars === max).map((p) => p.slug));
      },
    },
    {
      label: "Forks",
      render: (p, best) => (
        <span className={best ? "text-foreground font-bold" : "text-muted-foreground"}>
          {formatNumber(p.forks)}
        </span>
      ),
      getBest: (ps) => {
        const max = Math.max(...ps.map((p) => p.forks));
        return new Set(ps.filter((p) => p.forks === max).map((p) => p.slug));
      },
    },
    {
      label: "Open issues",
      render: (p, best) => (
        <span className={best ? "text-foreground font-bold" : "text-muted-foreground"}>
          {p.openIssues}
        </span>
      ),
      getBest: (ps) => {
        const min = Math.min(...ps.map((p) => p.openIssues));
        return new Set(ps.filter((p) => p.openIssues === min).map((p) => p.slug));
      },
    },
    {
      label: "Version",
      render: (p) => (
        <div className="flex gap-1 flex-wrap">
          {p.payloadMajors.map((v) => (
            <Badge
              key={v}
              variant="secondary"
              className={`${versionColors[v] || "bg-gray-100"} text-xs px-1.5 py-0`}
            >
              {v === "unknown" ? "v?" : `v${v}`}
            </Badge>
          ))}
        </div>
      ),
      getBest: () => new Set<string>(),
    },
    {
      label: "License",
      render: (p) => (
        <span className="text-muted-foreground text-xs">
          {p.license || "None"}
        </span>
      ),
      getBest: () => new Set<string>(),
    },
    {
      label: "Last updated",
      render: (p, best) => (
        <span className={best ? "text-foreground font-bold" : "text-muted-foreground"}>
          {formatRelativeTimeShort(p.lastUpdate)}
        </span>
      ),
      getBest: (ps) => {
        const max = Math.max(...ps.map((p) => new Date(p.lastUpdate).getTime()));
        return new Set(
          ps.filter((p) => new Date(p.lastUpdate).getTime() === max).map((p) => p.slug)
        );
      },
    },
    {
      label: "Created",
      render: (p) => (
        <span className="text-muted-foreground">
          {formatRelativeTimeShort(pluginCreatedOn(p) ?? p.createdAt)}
        </span>
      ),
      getBest: () => new Set<string>(),
    },
    {
      label: "Weekly downloads",
      render: (p, best) => (
        <span className={best ? "text-foreground font-bold" : "text-muted-foreground"}>
          {p.weeklyDownloads != null ? formatDownloads(p.weeklyDownloads) : "—"}
        </span>
      ),
      getBest: (ps) => {
        const withDl = ps.filter((p) => p.weeklyDownloads != null);
        if (withDl.length === 0) return new Set<string>();
        const max = Math.max(...withDl.map((p) => p.weeklyDownloads ?? 0));
        return new Set(withDl.filter((p) => p.weeklyDownloads === max).map((p) => p.slug));
      },
    },
    {
      label: "npm version",
      render: (p) => (
        <span className="text-muted-foreground font-mono text-xs">
          {p.latestVersion ? `v${p.latestVersion}` : "—"}
        </span>
      ),
      getBest: () => new Set<string>(),
    },
    {
      label: "Package size",
      render: (p, best) => (
        <span className={best ? "text-foreground font-bold" : "text-muted-foreground"}>
          {formatSize(p.unpackedSize)}
        </span>
      ),
      getBest: (ps) => {
        const withSize = ps.filter((p) => p.unpackedSize != null);
        if (withSize.length === 0) return new Set<string>();
        const min = Math.min(...withSize.map((p) => p.unpackedSize!));
        return new Set(withSize.filter((p) => p.unpackedSize === min).map((p) => p.slug));
      },
    },
    {
      label: "Health",
      render: (p, best) => {
        const health = getHealthDisplay(p);
        return (
          <div className="space-y-1">
            <div className="flex items-center gap-1.5">
              <span className={best ? "text-foreground font-bold text-sm" : "text-muted-foreground text-sm"}>
                {health.score}
              </span>
              <span className="text-muted-foreground text-xs">/ 100</span>
            </div>
            <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${health.color}`}
                style={{ width: `${health.score}%` }}
              />
            </div>
            <span className="text-xs text-muted-foreground">{health.label}</span>
          </div>
        );
      },
      getBest: (ps) => {
        const max = Math.max(...ps.map((p) => p.healthScore ?? 0));
        return new Set(ps.filter((p) => (p.healthScore ?? 0) === max).map((p) => p.slug));
      },
    },
  ];

  return (
    <Drawer open={open} onOpenChange={(next) => !next && onClose()}>
      <DrawerContent className="max-h-[85vh]">
        <DrawerHeader className="mx-auto w-full max-w-5xl">
          <DrawerTitle>Comparing {plugins.length} plugins</DrawerTitle>
          <DrawerDescription>The best value in each row is bold.</DrawerDescription>
        </DrawerHeader>
        <div className="mx-auto w-full max-w-5xl overflow-auto px-4 pb-8">
          <table className="w-full min-w-[34rem] table-fixed text-sm">
            <thead className="sticky top-0 z-10 bg-background">
              <tr className="border-b-2 border-foreground align-top">
                <td className="w-32" />
                {plugins.map((plugin) => (
                  <th key={plugin.slug} scope="col" className="p-3 text-left font-normal">
                    <a href={`/plugins/${plugin.slug}`} className="block truncate font-semibold capitalize underline-offset-4 hover:underline">
                      {plugin.name}
                    </a>
                    <span className="block truncate text-xs text-muted-foreground">by {plugin.owner}</span>
                    <button
                      type="button"
                      onClick={() => onRemove(plugin.slug)}
                      aria-label={`Remove ${plugin.name}`}
                      className="mt-1 cursor-pointer py-1 text-xs underline underline-offset-4 hover:text-destructive"
                    >
                      Remove
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const best = row.getBest(plugins);
                return (
                  <tr key={row.label} className="border-b border-foreground/20">
                    <th scope="row" className="py-3 pr-3 text-left font-normal text-muted-foreground">{row.label}</th>
                    {plugins.map((plugin) => (
                      <td key={plugin.slug} className="p-3">{row.render(plugin, best.has(plugin.slug))}</td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
