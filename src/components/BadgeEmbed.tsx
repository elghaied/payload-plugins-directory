'use client'

import { CopySnippet as Snippet } from './CopySnippet'
import { Block } from './Page'

export function BadgeEmbed({ slug, origin }: { slug: string; origin: string }) {
  const page = `${origin}/plugins/${encodeURIComponent(slug)}`
  const badge = `${origin}/badge/${encodeURIComponent(slug)}.svg`
  return (
    <Block
      title="Badge for your README"
      // eslint-disable-next-line @next/next/no-img-element -- remote SVG badge, not an optimisable raster
      aside={<img src={badge} alt="Payload Directory health badge" height={20} />}
    >
      <div className="space-y-4">
        <Snippet label="Markdown" value={`[![Payload Directory](${badge})](${page})`} />
        <Snippet label="HTML" value={`<a href="${page}"><img src="${badge}" alt="Payload Directory"></a>`} />
      </div>
    </Block>
  )
}
