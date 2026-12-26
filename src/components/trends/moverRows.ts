import { signed } from '@/lib/trends/chartModel'
import type { DownloadMover, StarMover } from '@/lib/trends/types'
import type { RankedRow } from './RankedList'

const percent = (p: number | null) =>
  p === null ? undefined : `${p >= 0 ? '+' : '−'}${Math.abs(p * 100).toFixed(1)}%`

export function starRow(m: StarMover): RankedRow {
  const single = m.plugins.length === 1
  return {
    key: m.fullName,
    href: `/plugins/${m.plugins[0].slug}`,
    avatar: m.ownerAvatar,
    title: single ? m.plugins[0].name : m.fullName,
    subtitle: single ? `by ${m.owner}` : `${m.plugins.length} plugins · by ${m.owner}`,
    value: `${signed(m.growth.delta)} ★`,
    valueLabel: `${m.growth.delta.toLocaleString('en-US')} new stars`,
    detail: percent(m.growth.pct),
  }
}

export function downloadRow(m: DownloadMover): RankedRow {
  return {
    key: m.slug,
    href: `/plugins/${m.slug}`,
    avatar: m.ownerAvatar,
    title: m.name,
    subtitle: `by ${m.owner}`,
    value: signed(m.growth.delta),
    valueLabel: `${m.growth.delta.toLocaleString('en-US')} more weekly downloads`,
    detail: percent(m.growth.pct),
  }
}
