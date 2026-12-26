import type { NpmData, PackageJson } from '@/types'
import { HttpError, RateLimitError, rateLimitResetAt, type FetchFn } from './http'
import { getPayloadVersion } from './packages'
import { isDay } from '@/lib/trends/days'

export const NPM_REGISTRY = 'https://registry.npmjs.org'
export const NPM_DOWNLOADS = 'https://api.npmjs.org/downloads/point'
export const NPM_DOWNLOADS_RANGE = 'https://api.npmjs.org/downloads/range'

export type DailyDownloads = { day: string; downloads: number }

/** Untrusted package name (it comes from other repos' package.json). */
export class InvalidNpmPackageNameError extends Error {
  constructor(value: string) {
    super(`Invalid npm package name: ${JSON.stringify(value)}`)
    this.name = 'InvalidNpmPackageNameError'
  }
}

// Lowercase url-safe segments, no leading `.`/`_`, optional `@scope/` prefix.
const PACKAGE_NAME = /^(?:@[a-z0-9~-][a-z0-9._~-]*\/)?[a-z0-9~-][a-z0-9._~-]*$/

function checkPackageName(name: string): string {
  if (typeof name !== 'string' || name.length > 214 || !PACKAGE_NAME.test(name)) {
    throw new InvalidNpmPackageNameError(String(name))
  }
  return name
}

/** Builds the URL and asserts it still points at the expected npm host. */
function buildUrl(base: string, path: string): string {
  const url = `${base}/${path}`
  if (new URL(url).origin !== new URL(base).origin) throw new Error(`Unexpected npm URL origin: ${url}`)
  return url
}

export type NpmPackageInfo = { data: NpmData; repositoryUrl: string | null }

export interface NpmClient {
  /** null when the package does not exist or has no `latest` tag. Rate limits throw RateLimitError, other failures HttpError. */
  getPackage(name: string): Promise<NpmPackageInfo | null>
  /** Registry metadata only (no download-count requests). null = 404. `hasLatest` is false when there is no `latest` dist-tag. */
  getRepository(name: string): Promise<{ hasLatest: boolean; repositoryUrl: string | null } | null>
  /** npm's daily download counts for `start`..`end` (UTC days, at most 18 months apart). null = 404. */
  getDailyDownloads(name: string, start: string, end: string): Promise<DailyDownloads[] | null>
}

type RepositoryField = string | { url?: string } | undefined
type RegistryVersion = Pick<PackageJson, 'dependencies' | 'devDependencies' | 'peerDependencies'> & {
  dist?: { unpackedSize?: number }
  repository?: RepositoryField
}
type RegistryDoc = {
  'dist-tags'?: Record<string, string>
  time?: Record<string, string>
  repository?: RepositoryField
  versions?: Record<string, RegistryVersion>
}

const repositoryUrl = (r: RepositoryField): string | null => (typeof r === 'string' ? r : r?.url) ?? null
const MAX_RANGE_CHARS = 100

/**
 * The `payload` range of the newest prerelease channel (`next`, `beta`, ...): the dist-tag published most recently,
 * and after `latest`. A plugin shipping a new Payload major there (v4 while it is in beta) supports it before `latest` does.
 */
function prereleasePayloadRange(meta: RegistryDoc, latest: string): string | null {
  const time = (v: string) => Date.parse(meta.time?.[v] ?? '') || 0
  let best: string | null = null
  for (const [tag, v] of Object.entries(meta['dist-tags'] ?? {})) {
    if (tag === 'latest' || typeof v !== 'string' || v === latest || time(v) <= time(latest)) continue
    if (!best || time(v) > time(best)) best = v
  }
  const range = best ? getPayloadVersion(meta.versions?.[best] ?? {}) : null
  return typeof range === 'string' && range.length <= MAX_RANGE_CHARS ? range : null
}

export function createNpmClient(opts: { fetch: FetchFn; now?: () => Date }): NpmClient {
  const now = opts.now ?? (() => new Date())

  async function get(url: string): Promise<Response | null> {
    const res = await opts.fetch(url)
    const resetAt = rateLimitResetAt(res, now())
    if (resetAt) throw new RateLimitError('npm', resetAt)
    if (res.status === 404) return null
    if (!res.ok) throw new HttpError(res.status, url)
    return res
  }

  /** A package with no download stats (404) or an unparseable body counts as 0; every other failure throws so a transient error never records 0. */
  async function downloads(url: string): Promise<number> {
    const res = await get(url)
    if (!res) return 0
    const text = await res.text() // body-read (network) errors propagate
    try {
      const body = JSON.parse(text) as { downloads?: unknown }
      return typeof body?.downloads === 'number' && Number.isFinite(body.downloads) ? body.downloads : 0
    } catch {
      return 0
    }
  }

  async function parseMeta(res: Response, url: string): Promise<RegistryDoc> {
    const text = await res.text() // body-read (network) errors propagate
    let meta: RegistryDoc
    try {
      meta = JSON.parse(text) as RegistryDoc
    } catch {
      throw new HttpError(res.status, url) // malformed registry JSON
    }
    if (!meta || typeof meta !== 'object') throw new HttpError(res.status, url)
    return meta
  }

  return {
    async getDailyDownloads(name, start, end) {
      if (!isDay(start) || !isDay(end)) throw new Error(`Invalid download range ${start}:${end}`)
      const url = buildUrl(NPM_DOWNLOADS_RANGE, `${start}:${end}/${encodeURIComponent(checkPackageName(name))}`)
      const res = await get(url)
      if (!res) return null
      const text = await res.text()
      let body: { downloads?: unknown }
      try {
        body = JSON.parse(text)
      } catch {
        throw new HttpError(res.status, url)
      }
      if (!Array.isArray(body?.downloads)) throw new HttpError(res.status, url)
      return body.downloads.filter(
        (d): d is DailyDownloads => typeof d?.day === 'string' && typeof d?.downloads === 'number' && Number.isFinite(d.downloads),
      )
    },

    async getRepository(name) {
      const url = buildUrl(NPM_REGISTRY, encodeURIComponent(checkPackageName(name)))
      const res = await get(url)
      if (!res) return null
      const meta = await parseMeta(res, url)
      const latest = meta['dist-tags']?.latest
      return {
        hasLatest: Boolean(latest),
        repositoryUrl: repositoryUrl(latest ? meta.versions?.[latest]?.repository : undefined) ?? repositoryUrl(meta.repository),
      }
    },

    async getPackage(name) {
      const id = encodeURIComponent(checkPackageName(name))
      const [metaRes, weeklyDownloads, monthlyDownloads] = await Promise.all([
        get(buildUrl(NPM_REGISTRY, id)),
        downloads(buildUrl(NPM_DOWNLOADS, `last-week/${id}`)),
        downloads(buildUrl(NPM_DOWNLOADS, `last-month/${id}`)),
      ])
      if (!metaRes) return null
      const meta = await parseMeta(metaRes, buildUrl(NPM_REGISTRY, id))
      const latest = meta['dist-tags']?.latest
      if (!latest) return null
      const version = meta.versions?.[latest]
      return {
        data: {
          weeklyDownloads,
          monthlyDownloads,
          latestVersion: latest,
          unpackedSize: version?.dist?.unpackedSize ?? null,
          lastPublish: meta.time?.[latest] ?? '',
          firstPublish: meta.time?.created ?? null,
          dependencyCount: Object.keys(version?.dependencies ?? {}).length,
          prereleasePayloadRange: prereleasePayloadRange(meta, latest),
        },
        repositoryUrl: repositoryUrl(version?.repository) ?? repositoryUrl(meta.repository),
      }
    },
  }
}
