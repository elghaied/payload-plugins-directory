import { computeStats, versionAdoption } from "@/lib/directory/stats";
import { OG_IMAGES } from "@/lib/siteOg";
import { getDirectoryMeta, getPluginSummaries } from "@/lib/directory/queries";
import { Metadata } from "next";
import Link from "next/link";
import { Block, Page, PageHeader } from "@/components/Page";
import { TrendChart } from "@/components/trends/TrendChart";
import { GrowthDetails, GrowthTiles } from "@/components/trends/GrowthPanel";
import { TrendRangePanel, TrendRangePicker, TrendRangeProvider } from "@/components/trends/TrendRange";
import { getTemplateSummaries } from "@/lib/templates/queries";
import { additionsByRange, additionsByYear } from "@/lib/trends/additions";
import { daysBetween, formatDay, utcToday } from "@/lib/trends/days";
import { perRange } from "@/lib/trends/ranges";
import { getEcosystemGrowth } from "@/lib/trends/queries";
import { cn } from "@/lib/utils";
import type { EcosystemGrowth } from "@/lib/trends/types";

export const metadata: Metadata = {
  title: "Ecosystem Stats — Payload Directory",
  description:
    "Statistics about the Payload CMS plugin ecosystem: growth over time, Payload version adoption, top contributors, licenses and downloads.",
  alternates: { canonical: "/stats" },
  openGraph: {
    url: "/stats",
    images: OG_IMAGES,
    title: "Ecosystem Stats — Payload Directory",
    description:
      "Statistics about the Payload CMS plugin ecosystem: growth over time, Payload version adoption, top contributors, licenses and downloads.",
  },
};

/** Horizontal bars of one series: the brand amber, every value printed. */
function Bars({ rows }: { rows: [label: string, count: number][] }) {
  const max = Math.max(...rows.map(([, count]) => count), 1);
  return (
    <ul className="space-y-2.5">
      {rows.map(([label, count]) => (
        <li key={label} className="flex items-center gap-3 text-sm">
          <span className="w-24 shrink-0 truncate">{label}</span>
          <span aria-hidden className="h-6 flex-1">
            <span className="block h-full rounded-r bg-[var(--brand-amber)]" style={{ width: `${count ? Math.max((count / max) * 100, 1) : 0}%` }} />
          </span>
          <span className="w-10 text-right font-medium tabular-nums">{count.toLocaleString("en-US")}</span>
        </li>
      ))}
    </ul>
  );
}

function Ranks({ rows, className }: { rows: { key: string; avatar: string; name: string; value: string }[]; className?: string }) {
  return (
    <ol className={cn("[&>li+li]:border-t [&>li]:border-foreground/20", className)}>
      {rows.map((row, i) => (
        <li key={row.key} className="flex items-center gap-3 py-2 sm:gap-4">
          <span aria-hidden className="w-6 shrink-0 text-lg font-semibold tabular-nums tracking-tight text-muted-foreground">{i + 1}</span>
          <img src={row.avatar} alt="" className="h-8 w-8 rounded-full" loading="lazy" />
          <span className="min-w-0 flex-1 truncate">{row.name}</span>
          <span className="whitespace-nowrap font-semibold tabular-nums">{row.value}</span>
        </li>
      ))}
    </ol>
  );
}

/** Headline numbers as plain type. */
function Numbers({ items }: { items: { label: string; value: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="flex flex-col-reverse justify-end">
          <dt className="mt-1 text-sm text-muted-foreground sm:text-base">{item.label}</dt>
          <dd className="text-4xl font-semibold tabular-nums tracking-[-0.04em] sm:text-6xl">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function formatDownloads(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
  return num.toString();
}

export const dynamic = "force-dynamic";

// A snapshot-query failure must not take down the rest of the stats page.
async function loadGrowth(): Promise<EcosystemGrowth | null> {
  try {
    return await getEcosystemGrowth();
  } catch (error) {
    console.error("[stats] getEcosystemGrowth failed", error);
    return null;
  }
}

export default async function StatsPage() {
  const [plugins, templates, meta, growth] = await Promise.all([
    getPluginSummaries(), getTemplateSummaries(), getDirectoryMeta(), loadGrowth(),
  ]);
  // One end day for every range: the latest snapshot, like the charts.
  const asOf = growth?.lastSnapshotDay ?? utcToday();
  const additions = additionsByRange(plugins, templates, asOf);
  const years = additionsByYear(plugins, templates, asOf);
  const stats = computeStats(plugins);
  const adoption = versionAdoption(plugins);
  const staleGrowth = growth?.lastSnapshotDay != null && daysBetween(growth.lastSnapshotDay, utcToday()) > 2;

  return (
    <Page>
      {/* A degraded render answers 200: keep it out of the index (React hoists this into <head>). */}
      {!growth && <meta name="robots" content="noindex" />}
      <PageHeader
        title="The ecosystem in numbers"
        intro={
          <>
            Every plugin and template listed here, counted. Updated {new Date(meta.lastUpdated).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })}. For the
            story behind the numbers, read <Link href="/articles/payload-in-2026" className="text-foreground underline underline-offset-4">Payload in 2026</Link>.
          </>
        }
      />

      <Numbers
        items={[
          { label: "plugins", value: stats.total.toLocaleString("en-US") },
          { label: "templates", value: templates.length.toLocaleString("en-US") },
          { label: "npm downloads a week", value: formatDownloads(stats.totalDownloadsWeekly) },
          { label: "stars on GitHub", value: formatDownloads(stats.totalStars) },
        ]}
      />

      <div className="mt-20 space-y-20 sm:mt-28 sm:space-y-28">
        <TrendRangeProvider asOf={asOf}>
          <Block id="growth" title="Growth" aside={<TrendRangePicker />}>
            <TrendRangePanel panels={perRange(({ key, days }) => <GrowthTiles additions={additions[key]} days={days} growth={growth} />)} />
            {growth ? (
              <div className="mt-14 grid gap-x-12 gap-y-14 lg:grid-cols-2">
                <TrendChart
                  title="Total GitHub stars"
                  metric="Total stars"
                  tone="stars"
                  series={growth.stars}
                  outdated={growth.outdated?.stars}
                  footnote="Across repositories of listed plugins; a monorepo is counted once."
                />
                <TrendChart
                  title="Total npm weekly downloads"
                  metric="Total weekly downloads"
                  tone="downloads"
                  series={growth.downloads}
                  outdated={growth.outdated?.downloads}
                  footnote="Sum of npm weekly downloads across listed plugins."
                />
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">Growth data is unavailable right now.</p>
            )}
            <div className="mt-14">
              <TrendRangePanel panels={perRange(({ key }) => <GrowthDetails additions={additions[key]} movers={growth?.movers[key] ?? null} />)} />
            </div>
            <p className="mt-10 max-w-prose text-sm text-muted-foreground">
              New plugins are dated by their first npm publish, or by their repository when they are not on npm; templates by
              their repository. Only plugins and templates listed today are counted.
            </p>
            {staleGrowth && growth?.lastSnapshotDay && (
              <p className="mt-2 text-sm text-muted-foreground">Data as of {formatDay(growth.lastSnapshotDay, true)}</p>
            )}
          </Block>
        </TrendRangeProvider>

        <Block title="Year by Year" split>
          <table className="w-full text-right text-sm tabular-nums sm:text-lg">
            <thead className="text-xs text-muted-foreground sm:text-sm">
              <tr>
                <th scope="col" className="pb-2 text-left font-medium">Year</th>
                <th scope="col" className="pb-2 font-medium">New plugins</th>
                <th scope="col" className="pb-2 font-medium">New templates</th>
                <th scope="col" className="pb-2 font-medium">New authors</th>
              </tr>
            </thead>
            <tbody>
              {years.map((y) => (
                <tr key={y.year} className="border-t border-foreground/20">
                  <th scope="row" className="py-2.5 text-left font-semibold">{y.year}</th>
                  <td>{y.plugins.toLocaleString("en-US")}</td>
                  <td>{y.templates.toLocaleString("en-US")}</td>
                  <td>{y.authors.toLocaleString("en-US")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Block>

        <Block
          title="Payload Version Adoption"
          intro="A plugin can support several versions, so the shares add up to more than 100%."
          split
        >
          <ul className="space-y-5">
            {adoption.map((row) => (
              <li key={row.major}>
                <p className="flex flex-wrap items-baseline justify-between gap-x-4 tabular-nums">
                  <span className="text-lg font-semibold">{row.label}</span>
                  <span className="text-sm">
                    <span className="text-lg font-semibold">{Math.round(row.pluginShare * 100)}%</span> of plugins, {Math.round(row.downloadShare * 100)}% of weekly downloads
                  </span>
                </p>
                <div aria-hidden className="mt-1.5 h-3 bg-foreground/10">
                  <div className="h-full rounded-r bg-[var(--brand-amber)]" style={{ width: `${row.plugins > 0 ? Math.max(row.pluginShare * 100, 1) : 0}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Block>

        <div className="grid gap-x-12 gap-y-20 lg:grid-cols-2">
          {stats.mostDownloaded.length > 0 && (
            <Block title="Most downloaded" intro="npm downloads a week.">
              <Ranks className="capitalize" rows={stats.mostDownloaded.map((p) => ({ key: p.packageName ?? p.name, avatar: p.avatar, name: p.name, value: formatDownloads(p.weeklyDownloads) }))} />
            </Block>
          )}
          {stats.mostDownloadedCommunity.length > 0 && (
            <Block title="Most downloaded, community only" intro="The same list without the plugins of the Payload team.">
              <Ranks className="capitalize" rows={stats.mostDownloadedCommunity.map((p) => ({ key: p.packageName ?? p.name, avatar: p.avatar, name: p.name, value: formatDownloads(p.weeklyDownloads) }))} />
            </Block>
          )}
          <Block title="Who made the most plugins">
            <Ranks rows={stats.topAuthors.map((a) => ({ key: a.name, avatar: a.avatar, name: a.name, value: String(a.count) }))} />
          </Block>
          <Block title="Health scores" intro={`The average is ${stats.avgHealth} of 100.`}>
            <Bars
              rows={[
                ["Excellent", stats.healthDistribution.excellent],
                ["Good", stats.healthDistribution.good],
                ["Fair", stats.healthDistribution.fair],
                ["Poor", stats.healthDistribution.poor],
              ]}
            />
          </Block>
          <Block title="Package sizes">
            <Bars rows={Object.entries(stats.sizeDistribution)} />
          </Block>
          <Block title="Licenses" intro={`${stats.licenseDistribution.length} different licenses are in use.`}>
            <Bars rows={stats.licenseDistribution.slice(0, 8)} />
          </Block>
        </div>

        <Block title="Also counted">
          <Numbers
            items={[
              { label: "official plugins", value: stats.official.toLocaleString("en-US") },
              { label: "community plugins", value: stats.community.toLocaleString("en-US") },
              { label: "plugins on npm", value: stats.pluginsWithNpmCount.toLocaleString("en-US") },
              { label: "forks on GitHub", value: formatDownloads(stats.totalForks) },
              { label: "stars, average", value: stats.avgStars.toLocaleString("en-US") },
              { label: "stars, median", value: stats.medianStars.toLocaleString("en-US") },
            ]}
          />
        </Block>
      </div>
    </Page>
  );
}
