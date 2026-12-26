import type { Metadata } from "next";
import { OG_IMAGES } from "@/lib/siteOg";
import { Block, Page, PageHeader } from "@/components/Page";
import { RankedList, type RankedRow } from "@/components/trends/RankedList";
import { downloadRow, starRow } from "@/components/trends/moverRows";
import { TrendEmpty } from "@/components/trends/TrendEmpty";
import { formatRelativeTime } from "@/lib/formatters";
import { insufficientMessage } from "@/lib/trends/chartModel";
import { addDays, daysBetween, formatDay } from "@/lib/trends/days";
import { TREND_WINDOW_DAYS, type Coverage } from "@/lib/trends/growth";
import { getTrendingData } from "@/lib/trends/queries";
import type { NewPlugin, RecentRepo, TrendingData } from "@/lib/trends/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Trending Payload Plugins — Payload Directory",
  description:
    "The fastest-growing Payload CMS plugins this week by GitHub stars and npm downloads, plus new and recently updated plugins.",
  alternates: { canonical: "/trending" },
  openGraph: {
    url: "/trending",
    images: OG_IMAGES,
    title: "Trending Payload Plugins — Payload Directory",
    description:
      "The fastest-growing Payload CMS plugins this week by GitHub stars and npm downloads, plus new and recently updated plugins.",
  },
};

function newRow(n: NewPlugin, today: string): RankedRow {
  return {
    key: n.slug,
    href: `/plugins/${n.slug}`,
    avatar: n.ownerAvatar,
    title: n.name,
    subtitle: `by ${n.owner} · ${n.reason === "new-repository" ? "new repository" : "newly listed"}`,
    value: formatDay(n.addedOn, n.addedOn.slice(0, 4) !== today.slice(0, 4)),
    valueLabel: `added ${formatDay(n.addedOn, true)}`,
  };
}

function recentRow(r: RecentRepo): RankedRow {
  const single = r.plugins.length === 1;
  return {
    key: r.fullName,
    href: `/plugins/${r.plugins[0].slug}`,
    avatar: r.ownerAvatar,
    title: single ? r.plugins[0].name : r.fullName,
    subtitle: single ? `by ${r.owner}` : `${r.plugins.length} plugins · by ${r.owner}`,
    value: formatRelativeTime(r.pushedAt),
    valueLabel: `last pushed ${formatRelativeTime(r.pushedAt)}`,
  };
}

function windowText(cov: Coverage) {
  if (!cov.lastDay) return undefined;
  return `${formatDay(addDays(cov.lastDay, -TREND_WINDOW_DAYS))} – ${formatDay(cov.lastDay, true)} (UTC snapshots)`;
}

/** Not ready: the usual collecting message. Ready but no entity has a baseline snapshot: say so, never "nothing grew". */
function comparisonMessage(cov: Coverage, comparable: boolean) {
  if (!cov.ready || !cov.lastDay) return insufficientMessage(cov);
  if (comparable) return insufficientMessage(cov);
  return `Not enough data to compare yet: there is no snapshot from about a week before ${formatDay(cov.lastDay, true)}.`;
}

export default async function TrendingPage() {
  let data: TrendingData;
  try {
    data = await getTrendingData();
  } catch (error) {
    console.error("[trending] getTrendingData failed", error);
    return (
      <Page>
        {/* A failed render answers 200: keep it out of the index (React hoists this into <head>). */}
        <meta name="robots" content="noindex" />
        <PageHeader title="Trending" intro="Trending data is unavailable right now." />
      </Page>
    );
  }
  const stale = data.lastSnapshotDay !== null && daysBetween(data.lastSnapshotDay, data.today) > 2;

  return (
    <Page>
        <PageHeader title="Trending" intro="What is growing in the Payload plugin ecosystem this week.">
          {stale && data.lastSnapshotDay && (
            <p className="mt-2 text-sm text-muted-foreground">Data as of {formatDay(data.lastSnapshotDay, true)}</p>
          )}
        </PageHeader>

        <div className="grid gap-x-12 gap-y-16 lg:grid-cols-2">
          <Block
            title="Most stars gained"
            intro={
              data.starsCoverage.ready && data.starsComparable
                ? `${windowText(data.starsCoverage)}. A repository with several plugins is counted once.`
                : undefined
            }
          >
            {data.starsCoverage.ready && data.starsComparable ? (
              <RankedList rows={data.stars.map(starRow)} empty="No repository gained stars this week." />
            ) : (
              <TrendEmpty message={comparisonMessage(data.starsCoverage, data.starsComparable)} />
            )}
          </Block>

          <Block
            title="Most downloads gained"
            intro={
              data.downloadsCoverage.ready && data.downloadsComparable
                ? `${windowText(data.downloadsCoverage)}. Change in npm weekly downloads.`
                : undefined
            }
          >
            {data.downloadsCoverage.ready && data.downloadsComparable ? (
              <RankedList rows={data.downloads.map(downloadRow)} empty="No plugin gained weekly downloads this week." />
            ) : (
              <TrendEmpty message={comparisonMessage(data.downloadsCoverage, data.downloadsComparable)} />
            )}
          </Block>

          <Block title="New in the last 30 days" intro="New repositories and newly listed plugins.">
            <RankedList rows={data.newThisMonth.map((n) => newRow(n, data.today))} empty="No new plugins in the last 30 days." />
          </Block>

          <Block title="Recently updated" intro="Latest pushes to plugin repositories.">
            <RankedList rows={data.recentlyUpdated.map(recentRow)} empty="No update information yet." />
          </Block>
        </div>
    </Page>
  );
}
