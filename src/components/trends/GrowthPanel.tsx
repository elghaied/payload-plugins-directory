import type { ReactNode } from 'react'
import { compactNumber, signed } from '@/lib/trends/chartModel'
import type { Added, Bucket, RangeAdditions } from '@/lib/trends/additions'
import { addDays, formatDay } from '@/lib/trends/days'
import type { Point } from '@/lib/trends/growth'
import type { EcosystemGrowth } from '@/lib/trends/types'
import { downloadRow, starRow } from './moverRows'
import { RankedList, type RankedRow } from './RankedList'

const HEADING = 'text-sm font-semibold'

function Tile({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="border-t border-foreground/20 pt-3">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-3xl font-semibold tabular-nums tracking-tight sm:text-5xl">{value}</dd>
      {detail && <dd className="mt-1 text-xs text-muted-foreground sm:text-sm">{detail}</dd>}
    </div>
  )
}

const addedTile = (label: string, a: Added) => (
  <Tile label={label} value={a.count.toLocaleString('en-US')} detail={a.previous === null ? 'all time' : `${a.previous.toLocaleString('en-US')} in the period before`} />
)

/** First to last point of the range: the same change the line chart above states. */
function seriesTile(label: string, series: Point[], days: number | null) {
  const last = series.at(-1)
  const first = last && series.find((p) => days === null || p.date >= addDays(last.date, -days))
  if (!last || !first || first === last) return <Tile label={label} value="–" detail="not enough snapshots" />
  const delta = last.value - first.value
  const change = first.value > 0 ? Math.round((delta / first.value) * 100) : 0
  const pct = change ? ` (${signed(change)}%)` : ''
  return <Tile label={label} value={signed(delta)} detail={`since ${formatDay(first.date, true)}${pct}`} />
}

/** One series, so no legend: the title names it. Values are printed when the bars are few enough to read them. */
function Bars({ title, buckets, field, unit }: { title: string; buckets: Bucket[]; field: 'plugins' | 'templates'; unit: string }) {
  const max = Math.max(...buckets.map((b) => b[field]), 1)
  const labelled = buckets.length <= 14
  return (
    <figure className="min-w-0">
      <figcaption className={HEADING}>{title}</figcaption>
      <div aria-hidden className="mt-3 flex h-48 items-end gap-0.5 sm:gap-1">
        {buckets.map((b) => (
          <div key={b.label} title={`${b.label}: ${b[field]}`} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end">
            {labelled && <span className="mb-1 text-xs tabular-nums text-muted-foreground">{b[field] || ''}</span>}
            <div
              className="w-full max-w-10 rounded-t bg-[var(--brand-amber)] group-hover:bg-foreground"
              style={{ height: `${b[field] ? Math.max((b[field] / max) * 85, 3) : 0}%` }}
            />
          </div>
        ))}
      </div>
      <div aria-hidden className="mt-1 flex justify-between border-t pt-1 text-xs text-muted-foreground">
        <span>{buckets[0]?.label}</span>
        {buckets.length > 1 && <span>{buckets.at(-1)?.label}</span>}
      </div>
      <details className="mt-2 text-xs">
        <summary className="cursor-pointer text-muted-foreground hover:text-foreground">Show data</summary>
        <div className="mt-2 max-h-48 overflow-y-auto">
          <table className="w-full text-left tabular-nums">
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr>
                <th scope="col" className="font-medium">{unit === 'week' ? 'Week ending' : unit === 'day' ? 'Day' : unit === 'month' ? 'Month' : 'Year'}</th>
                <th scope="col" className="text-right font-medium">Created</th>
              </tr>
            </thead>
            <tbody>
              {[...buckets].reverse().map((b) => (
                <tr key={b.label}>
                  <td>{b.label}</td>
                  <td className="text-right">{b[field].toLocaleString('en-US')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  )
}

function List({ title, rows, empty }: { title: string; rows: RankedRow[]; empty: string }) {
  return (
    <section className="min-w-0">
      <h3 className={`${HEADING} mb-3`}>{title}</h3>
      <RankedList rows={rows} empty={empty} />
    </section>
  )
}

function Majors({ majors, total }: Pick<RangeAdditions, 'majors'> & { total: number }): ReactNode {
  return (
    <section className="min-w-0">
      <h3 className={HEADING}>New plugins by Payload version</h3>
      <p className="mb-3 text-xs text-muted-foreground">A plugin can support several versions.</p>
      <ul className="space-y-2">
        {majors.map(({ major, count }) => (
          <li key={major} className="flex items-center gap-3 text-xs sm:text-sm">
            <span className="w-16 shrink-0">{major === 'unknown' ? 'Unknown' : `v${major}`}</span>
            <span aria-hidden className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
              <span className="block h-full rounded-full bg-[var(--brand-amber)]" style={{ width: `${total ? (count / total) * 100 : 0}%` }} />
            </span>
            <span className="w-10 text-right tabular-nums">{count.toLocaleString('en-US')}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

type Props = {
  additions: RangeAdditions
  days: number | null
  /** null when the snapshots could not be read. */
  growth: EcosystemGrowth | null
  movers: EcosystemGrowth['movers'][keyof EcosystemGrowth['movers']] | null
}

/** Headline numbers of one time range. */
export function GrowthTiles({ additions, days, growth }: Omit<Props, 'movers'>) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-3">
      {addedTile('New plugins', additions.plugins)}
      {addedTile('New templates', additions.templates)}
      {addedTile('New authors', additions.authors)}
      {growth && seriesTile('GitHub stars', growth.stars, days)}
      {growth && seriesTile('Weekly downloads', growth.downloads, days)}
      {days !== null && <Tile label="Plugins updated" value={additions.updatedPlugins.toLocaleString('en-US')} detail="repository changed in this period" />}
    </dl>
  )
}

/** Charts and rankings of one time range. */
export function GrowthDetails({ additions, movers }: Pick<Props, 'additions' | 'movers'>) {
  const { bucketUnit: unit, buckets } = additions
  return (
    <div className="grid gap-x-12 gap-y-14 lg:grid-cols-2">
      <Bars title={`New plugins per ${unit}`} buckets={buckets} field="plugins" unit={unit} />
      <Bars title={`New templates per ${unit}`} buckets={buckets} field="templates" unit={unit} />
      {movers && <List title="Most stars gained" rows={movers.stars.map(starRow)} empty="No repository gained stars in this period." />}
      {movers && <List title="Most weekly downloads gained" rows={movers.downloads.map(downloadRow)} empty="No plugin gained downloads in this period." />}
      <List
        title="Most downloaded new plugins"
        empty="No new plugin with downloads in this period."
        rows={additions.topNewPlugins.map(({ day, item }) => ({
          key: item.slug, href: `/plugins/${item.slug}`, avatar: item.ownerAvatar, title: item.name,
          subtitle: `by ${item.owner} · ${formatDay(day, true)}`,
          value: compactNumber(item.weeklyDownloads ?? 0), valueLabel: `${(item.weeklyDownloads ?? 0).toLocaleString('en-US')} weekly downloads`,
        }))}
      />
      <List
        title="New templates"
        empty="No new template in this period."
        rows={additions.newTemplates.map(({ day, item }) => ({
          key: item.slug, href: `/templates/${item.slug}`, avatar: item.ownerAvatar, title: item.name,
          subtitle: `by ${item.owner} · ${formatDay(day, true)}`,
          value: `${compactNumber(item.stars ?? 0)} ★`, valueLabel: `${(item.stars ?? 0).toLocaleString('en-US')} stars`,
        }))}
      />
      <Majors majors={additions.majors} total={additions.plugins.count} />
    </div>
  )
}
