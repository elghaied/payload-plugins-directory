import type { ReactNode } from "react";
import type { Metadata } from "next";
import { OG_IMAGES, TWITTER_IMAGES } from "@/lib/siteOg";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BadgeCheck, ExternalLink, Flag } from "lucide-react";
import { getPluginDetail, getSimilarPlugins } from "@/lib/directory/queries";
import { capReadme } from "@/lib/directory/readme";
import { README_MARKDOWN_MAX } from "@/lib/directory/readmeLimits";
import { getServerURL } from "@/lib/serverUrl";
import { BadgeEmbed } from "@/components/BadgeEmbed";
import { getPluginTrends } from "@/lib/trends/queries";
import { pluginCreatedOn } from "@/lib/trends/additions";
import { daysBetween, formatDay, utcToday } from "@/lib/trends/days";
import type { PluginTrends } from "@/lib/trends/types";
import { TrendChart } from "@/components/trends/TrendChart";
import { TrendRangePicker, TrendRangeProvider } from "@/components/trends/TrendRange";
import { Badge } from "@/components/ui/badge";
import { Block, CHIP, OfficialBadge, Page } from "@/components/Page";
import { CopySnippet } from "@/components/CopySnippet";
import { CategoryBreadcrumbs } from "@/components/CategoryBreadcrumbs";
import { SimilarPlugins } from "@/components/SimilarPlugins";
import { ReadmeHtml, ReadmePlain } from "@/components/ReadmeBody";
import { getCleanReadmeHtml } from "@/lib/directory/readmeClean";
import { PluginAiOverview } from "@/components/PluginAiOverview";
import { getCategoryNodes } from "@/lib/directory/taxonomy";
import { categoryHref, tagHref } from "@/lib/taxonomy/links";
import { trailFor } from "@/taxonomy/tree";
import {
  versionColors,
  formatRelativeTime,
  formatDate,
  formatNumber,
  formatDownloads,
  formatSize,
  getHealthDisplayFromScore,
} from "@/lib/formatters";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const plugin = await getPluginDetail(slug);
  if (!plugin) notFound();

  const title = `${plugin.name} — Payload Directory`;
  const description = (plugin.ai?.summary || plugin.description).slice(0, 160);

  return {
    title,
    description,
    alternates: { canonical: `/plugins/${encodeURIComponent(plugin.slug)}` },
    openGraph: {
      title,
      description,
      type: "website",
      images: OG_IMAGES,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: TWITTER_IMAGES,
    },
  };
}

// A trends failure must not take the detail page down; the rest of the page does not depend on it.
async function loadTrends(slug: string): Promise<PluginTrends | null> {
  try {
    return await getPluginTrends(slug);
  } catch (error) {
    console.error(`[trends] failed to load trends for ${slug}`, error);
    return null;
  }
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="border-t border-foreground/20 py-2.5 lg:flex lg:items-baseline lg:justify-between lg:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 font-medium tabular-nums [overflow-wrap:anywhere] lg:text-right">{children}</dd>
    </div>
  );
}

const SIDE_LINK = "inline-flex h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors";

export default async function PluginDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [plugin, trends, similar] = await Promise.all([getPluginDetail(slug), loadTrends(slug), getSimilarPlugins(slug)]);
  if (!plugin) notFound();
  // PluginTrends carries no lastSnapshotDay; derive it from the newest point of either series.
  const lastSnapshotDay = trends
    ? [trends.stars.at(-1)?.date, trends.downloads.at(-1)?.date].filter((d): d is string => !!d).sort().at(-1) ?? null
    : null;
  const today = utcToday();
  const staleTrends = lastSnapshotDay !== null && daysBetween(lastSnapshotDay, today) > 2;

  const filteredTopics = plugin.topics.filter((t) => t !== "payload-plugin");
  const trail = plugin.category ? trailFor(await getCategoryNodes(), plugin.category.path) : [];
  const readmeFull = plugin.readmeFull ? capReadme(plugin.readmeFull) : null;
  // The stored HTML covers the first README_MARKDOWN_MAX characters; the rest is on GitHub.
  const readmeHtml = plugin.readmeHtml ? await getCleanReadmeHtml(plugin.slug, plugin.readmeHtml, plugin.readmeRenderVersion ?? null) : null;
  const showFullReadme = !readmeHtml && Boolean(readmeFull && plugin.readme && readmeFull.text.length > plugin.readme.length);
  const readmeCut = (plugin.readmeFull?.length ?? 0) > README_MARKDOWN_MAX && readmeHtml !== null;

  const lead = plugin.customTagline ?? plugin.description;

  const createdOn = pluginCreatedOn(plugin) ?? plugin.createdAt;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: plugin.name,
    description: plugin.description,
    url: `${getServerURL()}/plugins/${plugin.slug}`,
    applicationCategory: "Plugin",
    operatingSystem: "Node.js",
    ...(plugin.category ? { applicationSubCategory: plugin.category.title } : {}),
    author: {
      "@type": "Person",
      name: plugin.owner,
    },
    dateModified: plugin.lastUpdate,
    dateCreated: createdOn,
    ...(plugin.license ? { license: plugin.license } : {}),
    ...(plugin.packageName
      ? { offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } }
      : {}),
    ...(plugin.npm?.latestVersion ? { softwareVersion: plugin.npm.latestVersion } : {}),
    ...(plugin.npm?.unpackedSize != null ? { fileSize: formatSize(plugin.npm.unpackedSize) } : {}),
  };

  const healthScore = plugin.healthScore ?? 0;
  const health = plugin.isArchived
    ? { color: "bg-red-500", label: "Archived" }
    : getHealthDisplayFromScore(healthScore);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
    <Page>
      {/* Breadcrumbs (categorised) or back navigation */}
      {trail.length > 0 ? (
        <CategoryBreadcrumbs trail={trail} current={plugin.name} />
      ) : (
        <Link href="/" replace className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          Back to directory
        </Link>
      )}

      <header className="mb-10 sm:mb-14">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
          <img
            src={plugin.logoUrl ?? plugin.ownerAvatar}
            alt={plugin.logoUrl ? `${plugin.name} logo` : ""}
            className={`h-16 w-16 shrink-0 sm:h-24 sm:w-24 ${plugin.logoUrl ? "rounded-lg bg-background object-contain" : "rounded-full"}`}
          />
          <div className="min-w-0">
            <h1 className="title-lg capitalize">{plugin.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-muted-foreground sm:mt-3">
              <span>by {plugin.owner}{plugin.collection && ` in ${plugin.collection}`}</span>
              {plugin.isOfficial && <OfficialBadge className="text-foreground" />}
              {plugin.payloadMajors.map((v) => (
                <Badge key={v} variant="secondary" className={versionColors[v]}>
                  {v === "unknown" ? "Payload version unknown" : `Payload ${v}`}
                </Badge>
              ))}
            </div>
          </div>
        </div>
        <p className="mt-6 max-w-3xl text-pretty text-lg sm:text-xl">{lead}</p>
      </header>

      <div className="grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1fr)_21rem]">
        {/* What to do with it, and the facts: first on phones, beside the text on wide screens */}
        <aside aria-label="Plugin details" className="min-w-0 lg:order-2">
          {plugin.npmPackage ? (
            <div className="mb-3 rounded-lg bg-brand p-4 text-ink [&_*]:text-ink [&_button:hover]:bg-ink/10 [&_code]:bg-ink/10 [&_code]:text-sm">
              <CopySnippet label="Install" value={`npm i ${plugin.npmPackage}`} />
            </div>
          ) : (
            <p className="mb-4 text-sm text-muted-foreground">We have not confirmed an npm package for this repository, so check the README for how to install it. Is it yours? The <code>repository</code> field of the published package has to point here.</p>
          )}
          <div className="mb-8 flex gap-2">
            <a href={plugin.url} target="_blank" rel="noopener noreferrer" className={`${SIDE_LINK} flex-1 bg-primary text-primary-foreground hover:bg-primary/85`}>
              GitHub
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
            {plugin.npmPackage && (
              <a href={`https://www.npmjs.com/package/${plugin.npmPackage}`} target="_blank" rel="noopener noreferrer" className={`${SIDE_LINK} flex-1 border border-foreground/25 hover:border-foreground`}>
                npm
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
          </div>

          {plugin.healthScore != null && (
            <div className="mb-5">
              <p className="flex items-baseline justify-between gap-3">
                <span className="font-semibold">Health: {health.label.toLowerCase()}</span>
                <span className="text-sm tabular-nums text-muted-foreground">{healthScore} of 100</span>
              </p>
              <div aria-hidden className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
                <div className={`h-full rounded-full ${health.color}`} style={{ width: `${healthScore}%` }} />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                From GitHub activity, stars, npm downloads, publish recency, dependency count, and package size.
              </p>
            </div>
          )}

          <dl className="grid grid-cols-2 gap-x-6 lg:block">
            {plugin.npm && <Fact label="Weekly downloads">{formatDownloads(plugin.npm.weeklyDownloads ?? 0)}</Fact>}
            <Fact label="Stars">{formatNumber(plugin.stars)}</Fact>
            <Fact label="Forks">{formatNumber(plugin.forks)}</Fact>
            <Fact label="Open issues">{plugin.openIssues}</Fact>
            {plugin.npm?.latestVersion && <Fact label="Latest version">{plugin.npm.latestVersion}</Fact>}
            {plugin.payloadVersionRange && <Fact label="Needs Payload">{plugin.payloadVersionRange}</Fact>}
            {plugin.npm?.prereleasePayloadRange && <Fact label="Prerelease needs">{plugin.npm.prereleasePayloadRange}</Fact>}
            {plugin.npm && <Fact label="Dependencies">{plugin.npm.dependencyCount ?? "–"}</Fact>}
            {plugin.npm?.unpackedSize != null && <Fact label="Size">{formatSize(plugin.npm.unpackedSize)}</Fact>}
            {plugin.license && <Fact label="License">{plugin.license}</Fact>}
            <Fact label="Updated"><span title={formatDate(plugin.lastUpdate)}>{formatRelativeTime(plugin.lastUpdate)}</span></Fact>
            {plugin.npm?.lastPublish && <Fact label="Published">{formatDate(plugin.npm.lastPublish)}</Fact>}
            <Fact label="Created">{formatDate(createdOn)}</Fact>
            {/* Only a category that resolves in the current tree (its trail) gets a link: never one to a 404. */}
            {plugin.category && trail.length > 0 && (
              <Fact label="Category"><Link href={categoryHref(plugin.category.path)} className="underline underline-offset-4">{plugin.category.title}</Link></Fact>
            )}
          </dl>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-foreground/20 pt-3 text-sm">
            {plugin.isOfficial ? (
              <span className="inline-flex items-center gap-1.5 py-1 text-muted-foreground">
                <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                Official Payload plugin
              </span>
            ) : (
              <>
                <Link href={`/claim/${encodeURIComponent(plugin.slug)}`} className="inline-flex items-center gap-1.5 py-1 underline-offset-4 hover:underline">
                  <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                  Claim this plugin
                </Link>
                <a
                  href={`https://github.com/elghaied/payload-plugins-directory/issues/new?title=${encodeURIComponent(`Report: ${plugin.name}`)}&body=${encodeURIComponent(`**Plugin ID:** ${plugin.slug}\n**Name:** ${plugin.name}\n**Owner:** ${plugin.owner}\n**URL:** ${plugin.url}\n\n**Reason for report:**\n`)}&labels=report`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 py-1 text-muted-foreground underline-offset-4 hover:text-destructive hover:underline"
                >
                  <Flag className="h-4 w-4" aria-hidden="true" />
                  Report
                </a>
              </>
            )}
          </div>
        </aside>

        <div className="min-w-0 space-y-12 sm:space-y-16">
          {/* AI overview (labelled), then the author's own words */}
          {plugin.ai && <PluginAiOverview {...plugin.ai} />}
          {plugin.authorDescription && plugin.authorDescription !== lead && (
            <Block title="From the author">
              <p className="max-w-prose text-lg leading-relaxed">{plugin.authorDescription}</p>
            </Block>
          )}

          {trends && (
            <TrendRangeProvider asOf={lastSnapshotDay}>
              <Block id="trends" title="Trends" aside={<TrendRangePicker />}>
                <div className={`grid gap-x-8 gap-y-10 ${plugin.npm ? "sm:grid-cols-2" : ""}`}>
                  <TrendChart
                    title={trends.sharedRepository ? "Repository stars" : "GitHub stars"}
                    metric="Stars"
                    tone="stars"
                    series={trends.stars}
                    outdated={trends.outdated?.stars}
                    footnote={
                      trends.sharedRepository
                        ? `Shared by ${trends.sharedRepository.pluginCount} plugins in ${trends.sharedRepository.fullName}.`
                        : undefined
                    }
                  />
                  {/* Same condition as the npm facts: snapshots only store non-NULL downloads, so a package without npm data never gets any. */}
                  {plugin.npm && (
                    <TrendChart
                      title="npm weekly downloads"
                      metric="Weekly downloads"
                      tone="downloads"
                      series={trends.downloads}
                      outdated={trends.outdated?.downloads}
                      footnote="Each point is npm's rolling 7-day download count."
                    />
                  )}
                </div>
                {staleTrends && lastSnapshotDay && (
                  <p className="mt-2 text-xs text-muted-foreground">Data as of {formatDay(lastSnapshotDay, true)}</p>
                )}
              </Block>
            </TrendRangeProvider>
          )}

          {/* README: rendered HTML (sanitized at sync time) or escaped plain text with a preview and the full text on demand */}
          {plugin.readme && (
            <Block title="README">
              {readmeHtml ? (
                <ReadmeHtml cleanHtml={readmeHtml} />
              ) : (
                <ReadmePlain source={plugin.readme} />
              )}
              {showFullReadme && readmeFull && (
                <details className="mt-4">
                  <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground">Full README</summary>
                  <div className="mt-3">
                    <ReadmePlain source={readmeFull.text} />
                  </div>
                </details>
              )}
              {(plugin.readmeTruncated || readmeFull?.truncated || readmeCut) && (
                <a
                  href={plugin.repositoryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-sm underline underline-offset-4"
                >
                  README truncated — read the full version on GitHub
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </Block>
          )}

          {(plugin.tagList.length > 0 || filteredTopics.length > 0) && (
            <Block title="Tags and topics">
              <div className="flex flex-wrap gap-2">
                {plugin.tagList.map((tag) => <Link key={tag.slug} href={tagHref(tag.slug)} className={`${CHIP} bg-secondary`}>{tag.title}</Link>)}
                {filteredTopics.map((topic) => <Link key={topic} href={`/?q=${encodeURIComponent(topic)}`} className={CHIP}>{topic}</Link>)}
              </div>
            </Block>
          )}

          {/* README badge: needs a configured public origin, never a guessed host */}
          {getServerURL() && <BadgeEmbed slug={plugin.slug} origin={getServerURL()} />}
        </div>
      </div>

      <SimilarPlugins plugins={similar} />
    </Page>
    </>
  );
}
