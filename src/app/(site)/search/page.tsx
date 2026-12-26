import type { Metadata } from "next";
import { OG_IMAGES } from "@/lib/siteOg";
import Link from "next/link";
import { Search as SearchIcon } from "lucide-react";
import { PluginListCard } from "@/components/PluginListCard";
import { TemplateMiniCard } from "@/components/templates/TemplateMiniCard";
import { Button } from "@/components/ui/button";
import { SEARCH_ICON, SEARCH_INPUT } from "@/components/HomeIntro";
import { Block, CHIP, Page, PageHeader } from "@/components/Page";
import { Input } from "@/components/ui/input";
import { MAX_QUERY_LENGTH } from "@/lib/search/query";
import { searchSite } from "@/lib/search/site";
import { categoryHref, tagHref } from "@/lib/taxonomy/links";

export const dynamic = "force-dynamic";

// Result pages are thin, unbounded and query-driven (and a busy/timeout page is transient): never indexed, links still followed.
// The canonical is /search without the query; absolute URLs come from metadataBase (getServerURL() in the layout).
export const metadata: Metadata = {
  title: "Search — Payload Directory",
  description: "Full-text search across Payload CMS plugin names, summaries, categories, tags and READMEs.",
  alternates: { canonical: "/search" },
  openGraph: { url: "/search", title: "Search — Payload Directory", images: OG_IMAGES },
  robots: { index: false, follow: true },
};

const browse = (
  <Link href="/" className="text-foreground underline underline-offset-4">
    browse the directory
  </Link>
);

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  const first = (Array.isArray(q) ? q[0] : q) ?? "";
  // Untrusted: bounded here too (by code points) before it reaches the input or the search layer. React escapes the text.
  const raw = Array.from(typeof first === "string" ? first : "").slice(0, MAX_QUERY_LENGTH).join("");
  const result = await searchSite(raw);

  return (
    <Page>
        <PageHeader title="Search" intro="Looks through names, summaries, categories, tags and READMEs of every plugin and template.">
          <form action="/search" method="get" role="search" className="mt-8 flex max-w-3xl flex-col gap-2 sm:flex-row">
            <div className="relative min-w-0 flex-1">
              <SearchIcon className={SEARCH_ICON} aria-hidden="true" />
              <Input
                type="search"
                name="q"
                defaultValue={raw}
                maxLength={MAX_QUERY_LENGTH}
                placeholder="s3 storage, seo sitemap, passkeys"
                aria-label="Search plugins and templates"
                className={SEARCH_INPUT}
                autoFocus={!raw}
              />
            </div>
            <Button type="submit" variant="brand" className="h-14 shrink-0 rounded-lg px-7 text-base">Search</Button>
          </form>
        </PageHeader>

        {!result ? (
          <p className="text-muted-foreground">
            Type a few words to search every listed plugin, or {browse}.
          </p>
        ) : result.status !== "ok" ? (
          <p role="status" className=" text-muted-foreground">
            Search is busy right now, try again in a moment, or {browse}.
          </p>
        ) : result.tooShort ? (
          <p className="text-muted-foreground">Type at least two characters to search.</p>
        ) : (
          <div className="space-y-8">
            <p className="break-words text-muted-foreground">
              {result.plugins.length} plugin{result.plugins.length === 1 ? "" : "s"} for{" "}
              <span className="font-medium text-foreground">&ldquo;{result.query}&rdquo;</span>
              {result.truncated && ` (query shortened to ${MAX_QUERY_LENGTH} characters)`}
            </p>

            {(result.categories.length > 0 || result.tags.length > 0) && (
              <div className="flex flex-wrap gap-2">
                {result.categories.map((c) => (
                  <Link
                    key={`c-${c.slug}`}
                    href={categoryHref(c.path)}
                    className={CHIP}
                  >
                    Category: {c.title}
                  </Link>
                ))}
                {result.tags.map((t) => (
                  <Link
                    key={`t-${t.slug}`}
                    href={tagHref(t.slug)}
                    className={CHIP}
                  >
                    #{t.title}
                  </Link>
                ))}
              </div>
            )}

            {result.hasMore && (
              <p className="text-muted-foreground">Showing the top {result.plugins.length} matches — refine your search.</p>
            )}

            {result.plugins.length === 0 ? (
              <p className="text-muted-foreground">
                {result.templates.length > 0 ? (
                  <>No plugins match, but templates do.</>
                ) : (
                  <>No plugins match. Try fewer or different words, or {browse}.</>
                )}
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-x-12 md:grid-cols-2">
                {result.plugins.map((plugin) => (
                  <PluginListCard key={plugin.slug} plugin={plugin} />
                ))}
              </div>
            )}

            {result.templates.length > 0 && (
              <Block id="search-templates" title="Templates">
                <div className="grid grid-cols-1 gap-x-12 md:grid-cols-2">
                  {result.templates.map((template) => (
                    <TemplateMiniCard key={template.slug} template={template} />
                  ))}
                </div>
              </Block>
            )}
          </div>
        )}
    </Page>
  );
}
