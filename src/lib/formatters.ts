import type { PluginSummary as Plugin } from "@/lib/directory/types";

/** Payload 4 carries the brand amber, 3 the ink; older and unknown versions step back. The label names the version. */
export const versionColors: Record<string, string> = {
  unknown: "bg-secondary text-muted-foreground",
  1: "bg-secondary text-muted-foreground",
  2: "bg-secondary text-muted-foreground",
  3: "bg-foreground text-background",
  4: "bg-brand text-ink",
};

const ago = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"} ago`;

export function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  if (diffMs < 0) return "Just now";
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return ago(diffDays, "day");
  if (diffDays < 30) return ago(Math.floor(diffDays / 7), "week");
  if (diffDays < 365) return ago(Math.floor(diffDays / 30), "month");
  return ago(Math.floor(diffDays / 365), "year");
}

export function formatRelativeTimeShort(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  if (diffMs < 0) return "now";
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)}mo ago`;
  return `${Math.floor(diffDays / 365)}y ago`;
}

export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatNumber(num: number): string {
  if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
  return num.toString();
}

export function formatDownloads(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
  return num.toString();
}

export function formatSize(bytes: number | null | undefined): string {
  if (bytes == null) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getHealthDisplay(plugin: Plugin): { color: string; label: string; score: number } {
  const score = plugin.healthScore ?? 0;
  if (plugin.isArchived) return { color: "bg-red-500", label: "Archived", score: 0 };
  if (score >= 75) return { color: "bg-emerald-500", label: "Excellent", score };
  if (score >= 50) return { color: "bg-green-500", label: "Good", score };
  if (score >= 25) return { color: "bg-yellow-500", label: "Fair", score };
  return { color: "bg-orange-500", label: "Poor", score };
}

export function getHealthDisplayFromScore(score: number): { color: string; label: string } {
  if (score >= 75) return { color: "bg-emerald-500", label: "Excellent" };
  if (score >= 50) return { color: "bg-green-500", label: "Good" };
  if (score >= 25) return { color: "bg-yellow-500", label: "Fair" };
  return { color: "bg-orange-500", label: "Poor" };
}

export function formatPluginCount(count: number): string {
  return `${count} ${count === 1 ? "plugin" : "plugins"}`;
}
