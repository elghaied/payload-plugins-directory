import { strictObject, z } from 'payload'
import { defineCLICommand } from 'payload/cli'
import { SNAPSHOT_TAGS } from '@/lib/cacheTags'
import { backfillDownloads } from '@/sync/downloadsBackfill'
import { withTimeout, type FetchFn } from '@/sync/http'
import { createNpmClient } from '@/sync/npm'
import { queueRevalidate } from '@/sync/taskKit'

export const backfillDownloadsCommand = defineCLICommand({
  description:
    "Fill past npm weekly-download snapshots from npm's daily history (default 365 days, max 540). npm's history replaces stored values for past days (today is the snapshot job's); safe to re-run.",
  input: strictObject({ days: z._default(z.string(), '365') }),
  handler: async ({ args, getPayload }) => {
    const days = Number(args.days)
    if (!Number.isInteger(days) || days < 1) throw new Error(`--days must be a positive whole number, got ${JSON.stringify(args.days)}`)
    const payload = await getPayload()
    const started = Date.now()
    const npm = createNpmClient({ fetch: withTimeout(globalThis.fetch as FetchFn) })
    const result = await backfillDownloads(payload, npm, { days })
    // The worker clears the stats and trending caches; without it they refresh within the hour.
    await queueRevalidate(payload, SNAPSHOT_TAGS)
    payload.logger.info({ ...result, failed: result.failed.length, seconds: Math.round((Date.now() - started) / 1000) }, 'Download backfill complete')
    if (result.failed.length) payload.logger.warn({ failed: result.failed }, 'Download backfill: packages npm did not answer for')
    return { result }
  },
})
