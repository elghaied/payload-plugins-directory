import { strictObject, z } from 'payload'
import { defineCLICommand } from 'payload/cli'
import { SNAPSHOT_TAGS } from '@/lib/cacheTags'
import { readSyncEnv } from '@/sync/deps'
import { createGitHubClient } from '@/sync/github'
import { withTimeout, type FetchFn } from '@/sync/http'
import { backfillStars } from '@/sync/starsBackfill'
import { queueRevalidate } from '@/sync/taskKit'

export const backfillStarsCommand = defineCLICommand({
  description:
    "Fill past star snapshots from GitHub's star history (default 365 days, max 1095). Only days without a snapshot are written; safe to re-run.",
  input: strictObject({ days: z._default(z.string(), '365') }),
  handler: async ({ args, getPayload }) => {
    const days = Number(args.days)
    if (!Number.isInteger(days) || days < 1) throw new Error(`--days must be a positive whole number, got ${JSON.stringify(args.days)}`)
    const payload = await getPayload()
    const started = Date.now()
    const github = createGitHubClient({ fetch: withTimeout(globalThis.fetch as FetchFn), token: readSyncEnv().githubToken })
    const result = await backfillStars(payload, github, { days })
    // The worker clears the stats and trending caches; without it they refresh within the hour.
    await queueRevalidate(payload, SNAPSHOT_TAGS)
    payload.logger.info({ ...result, failed: result.failed.length, seconds: Math.round((Date.now() - started) / 1000) }, 'Star backfill complete')
    if (result.failed.length) payload.logger.warn({ failed: result.failed }, 'Star backfill: repositories GitHub did not answer for')
    return { result }
  },
})
