import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AppWindow, Mail, Plus } from "lucide-react";
import { CopySnippet } from "@/components/CopySnippet";
import { PluginListCard } from "@/components/PluginListCard";
import { ProjectGallery } from "@/components/ProjectGallery";
import { TrendChart } from "@/components/trends/TrendChart";
import { TemplateCard } from "@/components/templates/TemplateCard";
import { getPluginSummaries } from "@/lib/directory/queries";
import { getCategoryIndex } from "@/lib/directory/taxonomy";
import { formatNumber } from "@/lib/formatters";
import { WALL } from "@/lib/recap/projects2026";
import {
  ADAPTERS, FIGMA, FRAMEWORKS, NOTABLE_PLUGINS, PAYLOAD_DOWNLOADS, PAYLOAD_NUMBERS, STAR_CLIMBERS, TANSTACK_DATES, VERSION_3_FEATURES, VERSION_4_DATES,
  VERSION_4_FEATURES, WORKS_WITH, type DatedLink,
} from "@/lib/recap/year2026";
import { categoryHref } from "@/lib/taxonomy/links";
import { getTemplateSummaries } from "@/lib/templates/queries";
import { additionsByYear, pluginCreatedOn } from "@/lib/trends/additions";
import { formatDay, utcToday } from "@/lib/trends/days";
import { ChartMotion } from "./ChartMotion";
import styles from "./recap.module.css";

const TITLE = "Payload in 2026 — Payload Directory";
const DESCRIPTION =
  "The year in Payload CMS: Payload in Figma Make, the version 4 beta, TanStack Start, new features, how the plugin ecosystem grew, notable plugins and templates, and sites the community built.";
const LAST_DAY = "2026-12-31";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/articles/payload-in-2026" },
  openGraph: { url: "/articles/payload-in-2026", images: [{ url: "/recap-2026/share.jpg", width: 1200, height: 630, alt: "Payload in 2026: the year in plugins, templates and sites" }], title: TITLE, description: DESCRIPTION },
};

export const dynamic = "force-dynamic";

const WIDE = "container mx-auto max-w-7xl px-4 sm:px-6";

function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={`${WIDE} pt-20 sm:pt-32`}>
      <h2 id={id} className={styles.heading}>{title}</h2>
      {intro && <p className="mt-3 max-w-2xl text-base text-muted-foreground sm:text-lg">{intro}</p>}
      <div className="mt-8 sm:mt-12">{children}</div>
    </section>
  );
}

function OutLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`underline-offset-4 hover:underline ${className ?? ""}`}>
      {children}
    </a>
  );
}

function Dates({ dates, className }: { dates: DatedLink[]; className: string }) {
  return (
    <ol className={`grid grid-cols-2 gap-y-6 ${className}`}>
      {dates.map((d) => (
        <li key={d.date} className="border-t-2 border-current pr-4 pt-3">
          <span className="block text-2xl font-semibold tracking-tight sm:text-3xl">{d.date}</span>
          <OutLink href={d.href} className="underline decoration-1">{d.text}</OutLink>
        </li>
      ))}
    </ol>
  );
}

/** A ready-made picture from public/recap-2026. Without `alt` it is decoration. */
function Picture({ name, alt = "", width, height, className }: { name: string; alt?: string; width: number; height: number; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- ready-made sizes in public/, no optimizer needed
  return <img src={`/recap-2026/${name}`} alt={alt} width={width} height={height} loading="lazy" decoding="async" className={className} />;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Column chart of one series; every value is printed, so it needs no tooltip or data table. */
function Columns({ items, unit }: { items: { label: string; value: number; strong: boolean }[]; unit: string }) {
  const most = Math.max(...items.map((i) => i.value), 1);
  const dense = items.length > 8;
  return (
    <ol data-chart="" className={`flex h-72 items-end sm:h-96 ${dense ? "gap-1 sm:gap-2" : "gap-2 sm:gap-4"}`}>
      {items.map(({ label, value, strong }) => (
        <li key={label} className="flex h-full min-w-0 flex-1 flex-col justify-end text-center tabular-nums">
          <span data-count className={!strong ? "text-sm text-muted-foreground sm:text-base" : dense ? "text-sm font-semibold sm:text-xl" : "text-2xl font-semibold sm:text-4xl"}>
            {value}<span className="sr-only"> {unit}</span>
          </span>
          <span
            aria-hidden
            data-grow
            className={`${styles.column} mt-2 block rounded-t ${strong ? "bg-[var(--brand-amber)]" : "bg-foreground/20"}`}
            style={{ height: `${(value / most) * 78}%` }}
          />
          <span className="border-t pt-2 text-xs text-muted-foreground sm:text-sm">{label}</span>
        </li>
      ))}
    </ol>
  );
}

/** One dot per listed plugin, the first `on` of them solid. Each colour is a single path of round line caps. */
function Dots({ total, on }: { total: number; on: number }) {
  const perRow = 50;
  const path = (from: number, to: number) =>
    Array.from({ length: Math.max(to - from, 0) }, (_, i) => `M${((from + i) % perRow) + 0.5} ${Math.floor((from + i) / perRow) + 0.5}h0`).join("");
  return (
    <svg aria-hidden data-chart="" viewBox={`0 0 ${perRow} ${Math.ceil(total / perRow)}`} className="w-full" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth={0.66}>
      <path d={path(on, total)} strokeOpacity={0.22} />
      <path d={path(0, on)} className={styles.sweep} />
    </svg>
  );
}

export default async function Recap2026Page() {
  const [plugins, templates, categories] = await Promise.all([getPluginSummaries(), getTemplateSummaries(), getCategoryIndex()]);
  const today = utcToday();
  const asOf = today < LAST_DAY ? today : LAST_DAY;
  const years = additionsByYear(plugins, templates, asOf);
  const [year, before] = years;
  const bySlug = new Map(plugins.map((p) => [p.slug, p]));
  // A plugin that is no longer listed drops out of the page.
  const notable = NOTABLE_PLUGINS.flatMap((slug) => bySlug.get(slug) ?? []);
  const climbers = STAR_CLIMBERS.flatMap((c) => {
    const plugin = bySlug.get(c.slug);
    return plugin ? [{ ...c, plugin }] : [];
  });
  const newTemplates = templates
    .filter((t) => t.createdAt.startsWith("2026"))
    .sort((a, b) => (b.stars ?? 0) - (a.stars ?? 0))
    .slice(0, 3);
  const newDays = plugins.flatMap((p) => {
    const day = pluginCreatedOn(p);
    return day?.startsWith("2026") && day <= asOf ? [{ day, categoryPath: p.categoryPath }] : [];
  });
  // Coloured from the month of the Payload 4 beta (October 9).
  const months = MONTHS.map((label, i) => ({
    label, value: newDays.filter((d) => Number(d.day.slice(5, 7)) === i + 1).length, strong: i >= 9,
  }));
  const sinceBeta = newDays.filter((d) => d.day >= "2026-10-09").length;
  const topCategories = categories
    .filter((c) => c.slug !== "other")
    .map((c) => ({ ...c, added: newDays.filter((d) => d.categoryPath === c.path).length }))
    .filter((c) => c.added > 0)
    .sort((a, b) => b.added - a.added)
    .slice(0, 8);
  const otherCategories = year.plugins - topCategories.reduce((sum, c) => sum + c.added, 0);
  const onVersion4 = plugins.filter((p) => p.payloadMajors.includes("4")).length;
  const numbers = [
    { label: "New plugin authors", value: formatNumber(year.authors), detail: `${before?.authors ?? 0} in 2025` },
    { label: "New templates", value: formatNumber(year.templates), detail: `${before?.templates ?? 0} in 2025` },
    ...PAYLOAD_NUMBERS,
  ];

  return (
    <div className={styles.page}>
      <ChartMotion />
      <header className="overflow-hidden pt-10 sm:pt-16">
        <div className={WIDE}>
          <h1 className={styles.title}>Payload in 2026</h1>
          <p className="mb-8 mt-5 max-w-2xl text-lg text-muted-foreground sm:mb-12 sm:mt-8 sm:text-2xl">
            Version 4 reached beta, Payload moved into Figma Make, and people built all of this.
          </p>
        </div>
        <div aria-hidden className={styles.wall}>
          {WALL.map((row) => (
            <div key={row[0]} className={styles.row}>
              {row.map((image) => (
                // eslint-disable-next-line @next/next/no-img-element -- ready-made sizes in public/, no optimizer needed
                <img
                  key={image}
                  src={`/recap-2026/${image}-480.webp`}
                  srcSet={`/recap-2026/${image}-480.webp 480w, /recap-2026/${image}.webp 960w`}
                  sizes="(min-width: 1024px) 23vw, 160px"
                  width={480}
                  height={300}
                  alt=""
                  decoding="async"
                />
              ))}
            </div>
          ))}
        </div>
      </header>

      <Section id="numbers" title={`${year.plugins} new plugins in one year`} intro="More than in all earlier years together.">
        <div className="grid gap-12 lg:grid-cols-[3fr_2fr] lg:gap-20">
          <figure>
            <Columns
              unit="new plugins in"
              items={[...years].reverse().map((y) => ({ label: y.year, value: y.plugins, strong: y === year }))}
            />
            <figcaption className="mt-4 text-sm text-muted-foreground">
              Plugins listed here as of {formatDay(asOf, true)}, by the year they were first published.{" "}
              <Link href="/stats" className="underline underline-offset-4 hover:text-foreground">See all stats</Link>
            </figcaption>
          </figure>
          <dl data-chart="" className="grid content-between gap-6">
            {numbers.map((n) => (
              <div key={n.label} className="grid grid-cols-[6.5rem_1fr] items-baseline gap-x-4 sm:grid-cols-[8.5rem_1fr]">
                <dt className="col-start-2 row-start-1 font-medium">{n.label}</dt>
                <dd data-count className="col-start-1 row-start-1 text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">{n.value}</dd>
                <dd className="col-start-2 text-sm text-muted-foreground">{n.detail}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Section>

      <Section id="pace" title="Growth sped up in autumn" intro={`${sinceBeta} of the new plugins came out since the first Payload 4 beta on October 9.`}>
        <div className="grid gap-14 lg:grid-cols-2 lg:gap-20">
          <figure>
            <figcaption className="mb-4 text-lg font-semibold">New plugins per month</figcaption>
            <Columns unit="new plugins in" items={months} />
            <p className="mt-4 text-sm text-muted-foreground">Coloured from October, the month of the beta.{asOf < LAST_DAY && " December is not over yet."}</p>
          </figure>
          <div>
            <h3 className="mb-4 text-lg font-semibold">Payload downloads per week</h3>
            {/* "stars" is the amber tone, the colour of this page. */}
            <div data-chart="" className={styles.line}>
              <TrendChart tall title="npm downloads of the payload package" metric="Weekly downloads" tone="stars" series={PAYLOAD_DOWNLOADS} />
            </div>
          </div>
        </div>
      </Section>

      <Section id="figma" title="Payload is now part of Figma Make" intro="Describe a site in Figma, and Make builds it with a real Payload backend behind it. Announced on October 15.">
        <figure>
          {/* On wider screens the prompt sits in the picture's empty speech bubble, then also the list in its free right side. */}
          <div className="@container relative lg:text-[#1c1b19]">
            <blockquote className="mb-4 rounded-2xl rounded-bl-none border-2 border-foreground p-6 text-2xl font-medium leading-snug tracking-tight md:absolute md:left-[8%] md:top-[6.4cqw] md:m-0 md:flex md:h-[18cqw] md:w-[23%] md:items-center md:border-0 md:p-0 md:text-center md:text-[1.6cqw] md:text-[#1c1b19]">
              {FIGMA.prompt}
            </blockquote>
            <Picture name="art-restaurant.webp" width={1600} height={686} className="aspect-[5/4] w-full rounded-lg object-cover object-[56%] md:aspect-auto md:h-auto" />
            <div className="mt-6 lg:absolute lg:left-[67%] lg:top-1/2 lg:mt-0 lg:w-[29%] lg:-translate-y-1/2">
              <p className="flex items-center gap-3 text-lg font-semibold lg:text-[1.6cqw]">
                <Picture name="logos/figma.svg" width={24} height={36} className="h-7 w-auto" />
                From one prompt you get
              </p>
              <ul className="mt-3 grid grid-cols-2 gap-2">
                {FIGMA.parts.map((part) => <li key={part} className="rounded-md bg-[#ffb224] px-4 py-4 font-semibold leading-tight text-[#1c1b19] lg:px-[1.2cqw] lg:py-[1.3cqw] lg:text-[1.35cqw]">{part}</li>)}
              </ul>
            </div>
          </div>
          <figcaption className="mt-3 text-sm text-muted-foreground">An example prompt from <OutLink href={FIGMA.help} className="underline">Figma&apos;s help page</OutLink></figcaption>
        </figure>
        <dl className="mt-10 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-5">
          {FIGMA.facts.map((f) => (
            <div key={f.title}>
              <dt className="text-lg font-semibold">{f.title}</dt>
              <dd className="mt-1 text-muted-foreground">{f.text}</dd>
            </div>
          ))}
        </dl>
        <OutLink href={FIGMA.announcement} className="mt-8 inline-block font-medium underline">Read Figma&apos;s announcement</OutLink>
      </Section>

      <section aria-labelledby="version-4" className={`${styles.amber} mt-20 py-16 sm:mt-32 sm:py-24`}>
        <div className={WIDE}>
          <h2 id="version-4" className={styles.heading}>Payload 4 arrives in beta</h2>
          <p className="mt-3 max-w-2xl sm:text-lg">The biggest change of the year. There is no date yet for the stable version.</p>
          <Dates dates={VERSION_4_DATES} className="mt-10 sm:mt-14 sm:grid-cols-4" />
          {VERSION_4_FEATURES.map(({ group, image, alt, features }) => (
            <div key={group} className="mt-14 sm:mt-24">
              <h3 className="text-2xl font-semibold tracking-tight sm:text-4xl">{group}</h3>
              <div className="mt-6 grid gap-x-12 gap-y-8 lg:grid-cols-[6fr_5fr]">
                <Picture name={`${image}.webp`} alt={alt} width={1400} height={875} className="h-auto w-full self-start rounded-lg shadow-[0_1.5rem_3rem_-1rem_rgb(28_27_25/0.45)]" />
                <ul className="grid content-between gap-x-8 gap-y-6 sm:grid-cols-2">
                  {features.map((f) => (
                    <li key={f.title}>
                      <h4 className="text-lg font-semibold tracking-tight"><OutLink href={f.href}>{f.title}</OutLink></h4>
                      <p className="mt-1">{f.text}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
          <p className="mt-6 text-sm">The pictures show the admin of Payload 4 beta 15, running on TanStack Start.</p>
          <p className="mt-14 max-w-2xl sm:mt-20">
            Before you upgrade: version 4 needs Node.js 24.22.3 or newer, and it drops the Slate editor and the UploadThing storage adapter.
          </p>
          {onVersion4 > 0 && (
            <figure className="mt-14 sm:mt-20">
              <figcaption className="mb-6 text-2xl font-semibold tracking-tight sm:text-3xl">
                {onVersion4} of the {plugins.length} plugins listed here already support it
              </figcaption>
              <Dots total={plugins.length} on={onVersion4} />
            </figure>
          )}
        </div>
      </section>

      <Section id="tanstack" title="Next.js is no longer the only home" intro="Next.js stays. Payload 4 just no longer depends on it, so it can run on other frameworks too. TanStack Start is the first.">
        <figure>
          <div className="@container relative text-[#1c1b19]">
            <Picture
              name="art-village.webp" width={1600} height={686} className="h-auto w-full rounded-lg"
              alt="One Payload box with paths to four paper houses: Next.js and TanStack Start are finished, two more are still being built."
            />
            <div aria-hidden>
              {[{ name: "Next.js", logo: "nextjs", place: "left-[17%]" }, { name: "TanStack Start", logo: "tanstack", place: "left-[38%]" }, { name: "Room for more", place: "left-[73%]" }].map(({ name, logo, place }) => (
                <span key={name} className={`absolute top-[10%] flex -translate-x-1/2 flex-col items-center gap-1 whitespace-nowrap text-[max(0.7rem,1.9cqw)] font-semibold tracking-tight ${place}`}>
                  {logo
                    ? <Picture name={`logos/${logo}.svg`} width={64} height={64} className="h-[max(1.5rem,5.5cqw)] w-auto" />
                    : <span className="grid size-[max(1.5rem,5.5cqw)] place-items-center rounded-full border-2 border-dashed border-current"><Plus className="size-1/2" /></span>}
                  {name}
                </span>
              ))}
              <Picture name="logos/payload.svg" width={64} height={64} className="absolute left-[50.4%] top-[87%] h-auto w-[4%] -translate-x-1/2 -translate-y-1/2" />
            </div>
          </div>
          <figcaption className="mt-10 sm:mt-14">
            <blockquote className="max-w-3xl text-2xl font-medium leading-snug tracking-tight sm:text-4xl sm:leading-tight">“{ADAPTERS.quote}”</blockquote>
            <p className="mt-3 text-sm text-muted-foreground">Payload, in <OutLink href={ADAPTERS.source} className="underline">the announcement of the beta</OutLink></p>
          </figcaption>
        </figure>
        <ol className="mt-10 grid gap-x-10 gap-y-8 sm:mt-14 sm:grid-cols-3">
          {ADAPTERS.layers.map((l) => (
            <li key={l.title}>
              <h3 className="text-xl font-semibold tracking-tight"><OutLink href={l.href}>{l.title}</OutLink></h3>
              <p className="mt-1 text-muted-foreground">{l.text}</p>
            </li>
          ))}
        </ol>
        <p className="mb-14 mt-8 max-w-3xl sm:mb-20">
          This is about where the admin runs. The website itself can already be built with anything that can call Payload&apos;s APIs. Payload has examples for{" "}
          {ADAPTERS.examples.map((e, i) => <span key={e.name}>{i > 0 && " and "}<OutLink href={e.href} className="underline">{e.name}</OutLink></span>)}.
        </p>
        <Dates dates={TANSTACK_DATES} className="sm:grid-cols-3 lg:grid-cols-5" />
        <table className="mt-14 w-full table-fixed text-left text-sm sm:mt-20 sm:text-lg">
          <caption className="sr-only">Payload on Next.js and on TanStack Start</caption>
          <thead className="text-xl tracking-tight sm:text-3xl">
            <tr>
              <td className="hidden w-1/5 sm:table-cell" />
              <th scope="col" className="pb-4 pr-4 align-bottom font-semibold">Next.js</th>
              <th scope="col" className="pb-4 align-bottom font-semibold">TanStack Start</th>
            </tr>
          </thead>
          <tbody>
            {FRAMEWORKS.map((f) => (
              <tr key={f.label} className="border-t align-top">
                <th scope="row" className="hidden py-4 pr-4 text-base font-normal text-muted-foreground sm:table-cell">{f.label}</th>
                {[f.next, f.tanstack].map((value) => (
                  <td key={value} className="py-4 pr-4 [overflow-wrap:anywhere]">
                    <span aria-hidden className="block text-xs text-muted-foreground sm:hidden">{f.label}</span>
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-10 max-w-2xl">
          <CopySnippet value="npx create-payload-app@beta --template blank-tanstack" label="Try Payload 4 on TanStack Start" />
        </div>
      </Section>

      <Section id="works-with" title="What Payload works with" intro="Everything on this list has official support or official instructions. The amber ones are new in 2026.">
        <Picture name="art-ship.webp" width={1600} height={686} className="mb-10 aspect-[2/1] w-full rounded-lg object-cover object-bottom sm:mb-14 sm:aspect-[3/1]" />
        <dl>
          {WORKS_WITH.map(({ title, href, items }) => (
            <div key={title} className="grid gap-x-8 gap-y-3 border-t py-5 sm:grid-cols-[1fr_4fr] sm:py-6">
              <dt className="text-lg font-semibold sm:pt-4"><OutLink href={href}>{title}</OutLink></dt>
              <dd>
                <ul className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-2 lg:grid-cols-4">
                  {items.map(({ name, logo, added }) => (
                    <li key={name} className={`flex items-center gap-3 rounded-lg p-2 pr-3 font-medium leading-tight ${added ? "bg-[#ffb224] text-[#1c1b19]" : "bg-muted"}`}>
                      <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-md bg-white text-[#1c1b19]">
                        {logo ? <Picture name={`logos/${logo}.svg`} width={32} height={32} className="size-8 object-contain" /> : title === "Email" ? <Mail /> : <AppWindow />}
                      </span>
                      <span>{name}{added && <span className="sr-only"> (new in 2026)</span>}</span>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="version-3" title="Version 3 kept shipping" intro="Twelve releases worth remembering.">
        <ol className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {VERSION_3_FEATURES.map((f) => (
            <li key={f.version}>
              <span className="flex items-baseline justify-between border-b pb-2">
                <span className="text-4xl font-semibold tracking-tighter tabular-nums">{f.version}</span>
                <span className="text-sm text-muted-foreground">{f.date}</span>
              </span>
              <OutLink href={f.href} className="mt-3 block">{f.text}</OutLink>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="projects" title="Built with Payload" intro="Sites and products people shared in Payload's Discord showcase this year. Some were launched earlier.">
        <ProjectGallery />
      </Section>

      {topCategories.length > 0 && (
        <Section id="categories" title="What the new plugins do" intro="The categories that grew the most this year.">
          <ol data-chart="" className="grid gap-x-20 gap-y-6 lg:grid-flow-col lg:grid-cols-2 lg:grid-rows-4">
            {topCategories.map((c) => (
              <li key={c.path}>
                <span className="flex items-baseline justify-between gap-4">
                  <Link href={categoryHref(c.path)} className="min-w-0 font-semibold underline-offset-4 hover:underline">{c.title}</Link>
                  <span data-count className="text-xl font-semibold tabular-nums">{c.added}<span className="sr-only"> new plugins</span></span>
                </span>
                <span aria-hidden data-grow className={`${styles.bar} mt-2 block h-3 rounded-r bg-[var(--brand-amber)]`} style={{ width: `${(c.added / topCategories[0].added) * 100}%` }} />
              </li>
            ))}
          </ol>
          {otherCategories > 0 && <p className="mt-6 text-sm text-muted-foreground">The other {otherCategories} new plugins are in smaller categories or have none.</p>}
        </Section>
      )}

      {notable.length > 0 && (
        <Section id="plugins" title="Notable new plugins" intro="Community plugins first published this year, among those with the most stars or downloads.">
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {notable.map((p) => <PluginListCard key={p.slug} plugin={p} />)}
          </div>
        </Section>
      )}

      {climbers.length > 0 && (
        <Section id="climbers" title="Most stars gained" intro="Community plugin repositories, January to December.">
          <ol data-chart="" className="space-y-5">
            {climbers.map(({ slug, repository, gained, plugin }) => (
              <li key={slug} className="grid grid-cols-[2.5rem_1fr] items-center gap-x-4 sm:grid-cols-[3rem_14rem_1fr]">
                {/* eslint-disable-next-line @next/next/no-img-element -- remote GitHub avatars, same as the rest of the site */}
                <img src={plugin.ownerAvatar} alt="" loading="lazy" className="h-10 w-10 rounded-full sm:h-12 sm:w-12" />
                <span className="min-w-0">
                  <Link href={`/plugins/${slug}`} className="block truncate font-semibold underline-offset-4 hover:underline">{repository.split("/")[1]}</Link>
                  <span className="block truncate text-sm text-muted-foreground">by {plugin.owner}</span>
                </span>
                <span className="col-start-2 mt-2 flex items-center gap-3 sm:col-start-3 sm:mt-0">
                  <span aria-hidden data-grow className={`${styles.bar} h-6 rounded-r bg-[var(--brand-amber)] sm:h-8`} style={{ width: `${(gained / climbers[0].gained) * 80}%` }} />
                  <span data-count className="shrink-0 font-semibold tabular-nums">+{gained}<span className="sr-only"> stars</span></span>
                </span>
              </li>
            ))}
          </ol>
        </Section>
      )}

      {newTemplates.length > 0 && (
        <Section id="templates" title="New templates to start from" intro="Created this year, with the most GitHub stars.">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {newTemplates.map((t) => <TemplateCard key={t.slug} template={t} />)}
          </div>
        </Section>
      )}
      <div className="h-20 sm:h-32" />
    </div>
  );
}
