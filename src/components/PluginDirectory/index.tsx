"use client";

import React, { useState, useMemo, useCallback, useRef, useEffect, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerClose, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import type { PluginSummary as Plugin } from "@/lib/directory/types";
import { SortOption, VersionFilter } from "../../types";
import { matchesCategory, matchesTag, resolveCategoryParam, resolveTagParam, sortRecentlyUpdated, UNCATEGORIZED, type CategoryOption, type TagOption } from "@/lib/directory/filters";
import { formatPluginCount, formatRelativeTime } from "@/lib/formatters";
import { pluginCreatedOn } from "@/lib/trends/additions";
import { cn } from "@/lib/utils";
import { ComparisonView } from "../ComparisonView";
import { HomeIntro, SEARCH_ICON, SEARCH_INPUT } from "../HomeIntro";
import { WIDE } from "../Page";
import { FilterPanel, type FilterValues } from "./FilterPanel";
import { PluginRow } from "./PluginRow";

const PAGE_SIZE = 24;
const createdOn = (p: Plugin) => pluginCreatedOn(p) ?? "";

const SORT_LABELS: Record<SortOption, string> = {
  recent: "Recently updated",
  popular: "Featured",
  stars: "Most stars",
  downloads: "Most downloads",
  health: "Health score",
  forks: "Most forks",
  created: "Recently created",
  name: "Name (A–Z)",
};

interface PluginDirectoryProps {
  plugins: Plugin[];
  metadata: {
    lastUpdated: string;
    totalCount: number;
  };
  categories: CategoryOption[];
  tags: TagOption[];
  /** The newest article, beside the search box. */
  banner?: ReactNode;
}

type SourceFilter = "all" | "official" | "community";

export const PluginDirectory: React.FC<PluginDirectoryProps> = ({ plugins, metadata, categories, tags, banner }) => {
  const searchParams = useSearchParams();
  const router = useRouter();

  const searchTerm = searchParams.get("q") || "";
  const rawSort = searchParams.get("sort");
  const sortBy: SortOption = rawSort && Object.hasOwn(SORT_LABELS, rawSort) ? (rawSort as SortOption) : "recent";
  const rawVersion = searchParams.get("version");
  const versionFilter: VersionFilter =
    rawVersion === "0"
      ? "unknown"
      : ["1", "2", "3", "4", "unknown"].includes(rawVersion ?? "")
        ? (rawVersion as VersionFilter)
        : "all";
  const rawSource = searchParams.get("source");
  const sourceFilter: SourceFilter = rawSource === "official" || rawSource === "community" ? rawSource : "all";
  const licenseFilter = searchParams.get("license") || "all";
  // Values the selects do not render (unknown, empty, renamed) fall back to "all".
  const tagTitles = useMemo(() => new Map(tags.map((t) => [t.slug, t.title])), [tags]);
  const uncategorizedCount = useMemo(() => plugins.filter((p) => !p.categoryPath).length, [plugins]);
  const categoryFilter = resolveCategoryParam(searchParams.get("category"), categories, uncategorizedCount);
  const tagFilter = resolveTagParam(searchParams.get("tag"), tags);

  // How far the list is opened: in the URL, so going back from a plugin finds the same rows.
  const shown = Math.max(PAGE_SIZE, Math.min(Number(searchParams.get("show")) || 0, plugins.length));

  // Debounced search: local state for immediate display, URL updates after 300ms
  const [localSearch, setLocalSearch] = useState(searchTerm);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync localSearch when URL changes externally (e.g., topic click, browser nav)
  useEffect(() => {
    setLocalSearch(searchTerm);
  }, [searchTerm]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, []);

  const licenses = useMemo(() => {
    const set = new Set(plugins.map((p) => p.license).filter(Boolean) as string[]);
    return Array.from(set).sort();
  }, [plugins]);

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      params.delete("show");
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === "" || value === "all" || value === "featured") {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      }
      const qs = params.toString();
      router.replace(qs ? `?${qs}` : "/", { scroll: false });
    },
    [searchParams, router]
  );

  // Memoize filtered and sorted plugins
  const filteredAndSortedPlugins = useMemo(() => {
    const searchLower = searchTerm.toLowerCase();

    // For the Featured sort: official plugins inherit the payload monorepo's
    // stars (~40k), which vastly inflates their ranking. Compute a fair
    // score by using the median of the top 10 community plugins' stars,
    // so official plugins rank among popular community ones, not above all.
    const communityByStars = plugins
      .filter((p) => !p.isOfficial)
      .map((p) => p.stars)
      .sort((a, b) => b - a);
    const top10 = communityByStars.slice(0, 10);
    const officialEffectiveStars =
      top10.length > 0
        ? top10[Math.floor(top10.length / 2)]
        : 0;

    const matching = plugins.filter((plugin) => {
      const matchesSearch =
        !searchTerm ||
        plugin.name.toLowerCase().includes(searchLower) ||
        plugin.description.toLowerCase().includes(searchLower) ||
        plugin.topics.some((topic) =>
          topic.toLowerCase().includes(searchLower)
        ) ||
        plugin.owner.toLowerCase().includes(searchLower) ||
        (plugin.packageName?.toLowerCase().includes(searchLower) ?? false) ||
        (plugin.tags?.some(
          (t) =>
            t.includes(searchLower) ||
            (tagTitles.get(t)?.toLowerCase().includes(searchLower) ?? false)
        ) ?? false);

      const matchesVersion =
        versionFilter === "all" ||
        plugin.payloadMajors.includes(versionFilter as Plugin["payloadMajors"][number]);

      const matchesSource =
        sourceFilter === "all" ||
        (sourceFilter === "official" && plugin.isOfficial) ||
        (sourceFilter === "community" && !plugin.isOfficial);

      const matchesLicense =
        licenseFilter === "all" || plugin.license === licenseFilter;

      const matchesTaxonomy =
        matchesCategory(plugin, categoryFilter, categories) && matchesTag(plugin, tagFilter);

      return matchesSearch && matchesVersion && matchesSource && matchesLicense && matchesTaxonomy;
    });
    // The other orders keep "recently updated" between equals (the sort is stable).
    return sortRecentlyUpdated(matching).sort((a, b) => {
      switch (sortBy) {
        case "popular": {
          // Official plugins inherit the payload repo's stars (~40k),
          // which isn't representative of the individual plugin's popularity.
          // Cap official plugin stars to the max community plugin stars
          // so they appear near the top but don't dominate the list.
          const aStars = a.isOfficial ? officialEffectiveStars : a.stars;
          const bStars = b.isOfficial ? officialEffectiveStars : b.stars;
          return bStars - aStars;
        }
        case "stars":
          return b.stars - a.stars;
        case "forks":
          return b.forks - a.forks;
        case "created":
          return createdOn(b).localeCompare(createdOn(a));
        case "downloads":
          return (b.weeklyDownloads ?? 0) - (a.weeklyDownloads ?? 0);
        case "health":
          return (b.healthScore ?? 0) - (a.healthScore ?? 0);
        case "name":
          return a.name.localeCompare(b.name);
        default:
          return 0;
      }
    });
  }, [plugins, searchTerm, sortBy, versionFilter, sourceFilter, licenseFilter, categoryFilter, tagFilter, categories, tagTitles]);

  const recentlyAdded = useMemo(
    () => [...plugins].sort((a, b) => createdOn(b).localeCompare(createdOn(a))).slice(0, 4),
    [plugins]
  );

  // A changed filter starts at the first result again; it never scrolls down.
  const resultsRef = useRef<HTMLDivElement>(null);
  const backToResults = useCallback(() => {
    const el = resultsRef.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView();
  }, []);

  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      setLocalSearch(value);
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
      searchTimerRef.current = setTimeout(() => {
        updateParams({ q: value });
      }, 300);
    },
    [updateParams]
  );

  const setFilter = useCallback((key: string, value: string | null) => {
    updateParams({ [key]: value });
    backToResults();
  }, [updateParams, backToResults]);

  const handleOwnerClick = useCallback((owner: string) => setFilter("q", owner), [setFilter]);

  const showMore = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("show", String(shown + PAGE_SIZE));
    // Next keeps useSearchParams in step with replaceState; no server render for rows that are already here.
    window.history.replaceState(null, "", `?${params}`);
  };

  // Compare mode
  const [compareMode, setCompareMode] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const handleToggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else if (next.size < 3) {
        next.add(id);
      }
      return next;
    });
  }, []);

  const endCompare = () => {
    setCompareMode(false);
    setSelectedIds(new Set());
  };

  const selectedPlugins = useMemo(
    () => plugins.filter((p) => selectedIds.has(p.slug)),
    [plugins, selectedIds]
  );

  const { versions, sources } = useMemo(() => {
    const major = (m: Plugin["payloadMajors"][number]) => plugins.filter((p) => p.payloadMajors.includes(m)).length;
    const official = plugins.filter((p) => p.isOfficial).length;
    return {
      versions: (["4", "3", "2", "1", "unknown"] as const).map((m) => ({ value: m, label: m === "unknown" ? "Unknown" : `v${m}`, count: major(m) })),
      sources: [
        { value: "official", label: "Payload", count: official },
        { value: "community", label: "Community", count: plugins.length - official },
      ],
    };
  }, [plugins]);

  const values: FilterValues = { version: versionFilter, source: sourceFilter, license: licenseFilter, category: categoryFilter, tag: tagFilter };
  const labels: FilterValues = {
    version: versionFilter === "unknown" ? "Version unknown" : `v${versionFilter}`,
    source: sourceFilter === "official" ? "Official" : "Community",
    license: licenseFilter,
    category: categoryFilter === UNCATEGORIZED ? "Uncategorized" : (categories.find((c) => c.slug === categoryFilter)?.title ?? categoryFilter),
    tag: `#${tagTitles.get(tagFilter) ?? tagFilter}`,
  };
  const activeFilters = (Object.keys(values) as (keyof FilterValues)[]).filter((key) => values[key] !== "all");
  const clearAll = () => updateParams({ q: null, version: null, source: null, license: null, category: null, tag: null });

  const filterProps = { categories, tags, licenses, versions, sources, uncategorizedCount, values, onChange: setFilter };
  const count = filteredAndSortedPlugins.length;

  return (
    <>
      <HomeIntro
        banner={banner}
        title={`${metadata.totalCount} Payload CMS plugins from the community and the Payload team. Find one, check how healthy it is, and install it.`}
        search={
          <form role="search" className="relative" onSubmit={(e) => { e.preventDefault(); resultsRef.current?.scrollIntoView(); }}>
            <label htmlFor="plugin-search" className="sr-only">Search plugins</label>
            <Search className={SEARCH_ICON} aria-hidden="true" />
            <Input
              id="plugin-search"
              type="search"
              enterKeyHint="search"
              placeholder="Search by name, topic or author"
              className={SEARCH_INPUT}
              value={localSearch}
              onChange={handleSearchChange}
            />
          </form>
        }
      >
        <p role="status" className="mt-3 text-sm text-muted-foreground">
          {searchTerm ? (
            <>{formatPluginCount(count)} matching &ldquo;<span className="font-medium text-foreground">{searchTerm}</span>&rdquo;</>
          ) : (
            <>Updated {formatRelativeTime(metadata.lastUpdated).toLowerCase()} from GitHub and npm</>
          )}
        </p>
        <section aria-labelledby="just-added" className="mt-8 hidden sm:block">
          <h2 id="just-added" className="text-sm font-semibold">Just added</h2>
          <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3">
            {recentlyAdded.map((plugin) => (
              <li key={plugin.slug} className="flex min-w-0 items-center gap-3">
                <img src={plugin.ownerAvatar} alt="" className="h-9 w-9 shrink-0 rounded-full" loading="lazy" />
                <div className="min-w-0 leading-tight">
                  <Link href={`/plugins/${plugin.slug}`} className="block truncate font-medium capitalize underline-offset-4 hover:underline">{plugin.name}</Link>
                  <span className="text-sm text-muted-foreground">{formatRelativeTime(createdOn(plugin))}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </HomeIntro>

      <div className={cn(WIDE, "mt-12 sm:mt-20")}>
        <div ref={resultsRef} className="grid scroll-mt-16 gap-x-12 border-t-2 border-foreground lg:grid-cols-[14.5rem_minmax(0,1fr)]">
          <aside aria-label="Filters" className="hidden lg:block">
            <div className="sticky top-16 max-h-[calc(100vh-4rem)] -mx-2 overflow-y-auto overflow-x-hidden px-2 pb-8 pt-5 [scrollbar-width:thin]">
              <FilterPanel variant="sidebar" {...filterProps} />
            </div>
          </aside>

          <div className="min-w-0">
            <div className="sticky top-16 z-20 flex flex-wrap items-center gap-2 bg-background py-3">
              <h2 className="mr-auto w-full text-lg font-semibold tracking-tight sm:w-auto">{formatPluginCount(count)}</h2>
              <Button variant="outline" onClick={() => setFilterDrawerOpen(true)} className="cursor-pointer px-3 lg:hidden">
                <SlidersHorizontal aria-hidden="true" />
                Filter{activeFilters.length > 0 && ` (${activeFilters.length})`}
              </Button>
              <Select value={sortBy} onValueChange={(value) => setFilter("sort", value === "recent" ? null : value)}>
                <SelectTrigger className="w-auto min-w-0 flex-1 gap-1 px-2.5 border-foreground/25 sm:w-44 sm:flex-none" aria-label="Sort plugins">
                  <SelectValue>{SORT_LABELS[sortBy]}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(SORT_LABELS) as SortOption[]).map((s) => <SelectItem key={s} value={s}>{SORT_LABELS[s]}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button variant={compareMode ? "default" : "outline"} aria-pressed={compareMode} onClick={compareMode ? endCompare : () => setCompareMode(true)} className="cursor-pointer px-3 sm:px-4">
                {compareMode ? "Stop" : "Compare"}
              </Button>
            </div>

            {(activeFilters.length > 0 || searchTerm) && (
              <div className="flex flex-wrap items-center gap-2 pb-4" data-testid="active-filters">
                {activeFilters.map((key) => (
                  <button
                    key={key}
                    type="button"
                    aria-label={`Remove filter ${labels[key]}`}
                    onClick={() => setFilter(key, null)}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full bg-foreground px-3 text-sm text-background hover:bg-foreground/85 sm:min-h-8"
                  >
                    {labels[key]}
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ))}
                <button type="button" onClick={clearAll} className="min-h-[44px] cursor-pointer px-2 text-sm underline underline-offset-4 sm:min-h-8">
                  Clear filters
                </button>
              </div>
            )}

            {count === 0 ? (
              <div className="border-t border-foreground/20 py-16" role="status">
                <h3 className="title-md">No plugins found</h3>
                <p className="mt-2 max-w-md text-muted-foreground">
                  Try fewer words or remove a filter. <Link href={`/search?q=${encodeURIComponent(searchTerm)}`} className="underline underline-offset-4">Search the READMEs too</Link>.
                </p>
                <Button variant="outline" className="mt-5 cursor-pointer" onClick={clearAll}>Clear filters</Button>
              </div>
            ) : (
              <ul>
                {filteredAndSortedPlugins.slice(0, shown).map((plugin) => (
                  <PluginRow
                    key={plugin.slug}
                    plugin={plugin}
                    onOwnerClick={handleOwnerClick}
                    compareMode={compareMode}
                    isSelected={selectedIds.has(plugin.slug)}
                    onToggleSelect={handleToggleSelect}
                  />
                ))}
              </ul>
            )}

            {count > shown && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-foreground/20 pt-6">
                <Button size="lg" className="cursor-pointer" onClick={showMore}>Show {Math.min(PAGE_SIZE, count - shown)} more</Button>
                <span className="text-sm text-muted-foreground">{shown} of {count} shown</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Filters on phones and tablets */}
      <Drawer open={filterDrawerOpen} onOpenChange={setFilterDrawerOpen}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Filter plugins</DrawerTitle>
          </DrawerHeader>
          <div className="max-h-[70vh] overflow-y-auto px-4 pb-6">
            <FilterPanel variant="drawer" {...filterProps} />
            <div className="mt-6 flex gap-2">
              {activeFilters.length > 0 && (
                <Button variant="outline" size="lg" className="flex-1 cursor-pointer" onClick={() => updateParams({ version: null, source: null, license: null, category: null, tag: null })}>
                  Clear
                </Button>
              )}
              <DrawerClose asChild>
                <Button size="lg" className="flex-1 cursor-pointer">Show {formatPluginCount(count)}</Button>
              </DrawerClose>
            </div>
          </div>
        </DrawerContent>
      </Drawer>

      {compareMode && !comparing && (
        <div className="fixed bottom-6 left-1/2 z-30 flex w-max max-w-[92vw] -translate-x-1/2 items-center gap-3 rounded-lg bg-brand p-2 pl-4 text-sm font-medium text-ink">
          <p role="status" className="py-2">
            {selectedIds.size === 0 ? "Pick 2 or 3 plugins to compare" : selectedIds.size === 1 ? "Pick 1 more to compare" : selectedIds.size === 2 ? "2 picked, room for 1 more" : "3 picked"}
          </p>
          {selectedIds.size >= 2 && (
            <Button onClick={() => setComparing(true)} className="cursor-pointer bg-ink text-paper hover:bg-ink/85">Compare {selectedIds.size}</Button>
          )}
        </div>
      )}

      <ComparisonView
        open={comparing}
        plugins={selectedPlugins}
        onRemove={(slug) => {
          if (selectedIds.size <= 2) setComparing(false);
          handleToggleSelect(slug);
        }}
        onClose={() => setComparing(false)}
      />
    </>
  );
};
