import { addDays, utcDay, type Day } from '@/lib/trends/days'
import { HttpError, RateLimitError, rateLimitResetAt, type FetchFn } from './http'

export interface GitHubRepo {
  id: number
  name: string
  full_name: string
  description: string | null
  stargazers_count: number
  forks_count: number
  pushed_at: string
  created_at: string
  html_url: string
  topics?: string[]
  owner: { login: string; avatar_url: string }
  default_branch: string
  license: { spdx_id: string } | null
  open_issues_count: number
  archived: boolean
  is_template?: boolean
  /** The repository's About → Website field. */
  homepage?: string | null
}

export interface GitHubContent {
  name: string
  path: string
  type: 'dir' | 'file' | 'symlink' | 'submodule'
}

export type RawFileLimit = { maxBytes: number; overflow: 'truncate' | 'missing' }
export const DEFAULT_RAW_LIMIT: RawFileLimit = { maxBytes: 512 * 1024, overflow: 'truncate' }

/**
 * Reads at most `maxBytes` of a response body as UTF-8 and cancels the rest of the download. A multi-byte character
 * cut at the limit is dropped. `truncated` is true when the body was longer than `maxBytes`.
 */
export async function readTextLimited(res: Response, maxBytes: number): Promise<{ text: string; truncated: boolean }> {
  if (!res.body) return { text: '', truncated: false }
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let received = 0
  let text = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return { text: text + decoder.decode(), truncated: false }
    const room = maxBytes - received
    if (value.byteLength > room) {
      text += decoder.decode(value.subarray(0, room), { stream: true }) // no final flush: drops a cut character
      await reader.cancel().catch(() => undefined)
      return { text, truncated: true }
    }
    received += value.byteLength
    text += decoder.decode(value, { stream: true })
  }
}

/**
 * `count`: current stargazers. `added`: stars added per UTC day, newest first, back to at least `since` or to the
 * repository's creation week (`reachedCreation`). Removed stars are in neither, so they always agree.
 */
export type StarHistory = { count: number; added: { day: Day; stars: number }[]; reachedCreation: boolean }

export type GitHubQuota = { remaining: number; limit: number; resetAt: string }
export type SearchResult = { repos: GitHubRepo[]; complete: boolean; totalCount: number }

export interface GitHubClient {
  /** `topic:payload-plugin fork:true`, every page up to GitHub's 1000-result cap. Archived repos are kept (spec §4.3). */
  searchTopicRepos(): Promise<SearchResult>
  /** Any repository search (`q` as typed on github.com, e.g. `topic:payload-template`), up to `cap` results. */
  searchRepos(query: string, cap?: number): Promise<SearchResult>
  /** By numeric id when known (survives renames), else by full name. null = 404. */
  getRepo(ref: { githubId?: number | null; fullName: string }): Promise<GitHubRepo | null>
  /** Directory listing via the contents API. null = 404, or the path is not a directory. */
  listDirectory(fullName: string, dir: string, ref: string): Promise<GitHubContent[] | null>
  /**
   * File body from raw.githubusercontent.com (no API quota). null = 404; any other failure throws. The body is
   * untrusted: at most `limit.maxBytes` are read (default DEFAULT_RAW_LIMIT), then the download is cancelled and the
   * text is truncated (`overflow: 'truncate'`) or the file is treated as missing (`overflow: 'missing'`, null).
   */
  getRawFile(fullName: string, ref: string, path: string, limit?: RawFileLimit): Promise<string | null>
  /** Committer date of the latest commit touching `path` on `ref`. null = 404 or no commit. */
  lastCommitDate(fullName: string, path: string, ref: string): Promise<string | null>
  /**
   * GitHub's privacy-safe star history (`/stargazers/history`, 30 weeks per page, newest first) plus the current count.
   * The old stargazer list is admin-only since July 2026. null = 404.
   */
  getStarHistory(ref: { githubId?: number | null; fullName: string }, since: Day): Promise<StarHistory | null>
  /** Last core-API quota seen in response headers (shown by the job-health widget). */
  readonly quota: GitHubQuota | null
}

/** Untrusted repo name, directory, file path or ref (they come from search results and other repos' package.json). */
export class InvalidGitHubPathError extends Error {
  constructor(what: string, value: string) {
    super(`Invalid GitHub ${what}: ${JSON.stringify(value)}`)
    this.name = 'InvalidGitHubPathError'
  }
}

const FULL_NAME = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})\/[A-Za-z0-9._-]{1,100}$/
const CONTROL = /[\u0000-\u001f\u007f]/

/** The full name, or InvalidGitHubPathError when it is not a valid `owner/repo`. */
export function checkFullName(fullName: string): string {
  if (!FULL_NAME.test(fullName)) throw new InvalidGitHubPathError('repository name', fullName)
  const repo = fullName.split('/')[1]
  if (repo === '.' || repo === '..') throw new InvalidGitHubPathError('repository name', fullName)
  return fullName
}

/** encodeURIComponent throws URIError on lone surrogates; surface it as an invalid path. */
function safeEncode(segments: string[], what: string, original: string): string {
  try {
    return segments.map(encodeURIComponent).join('/')
  } catch {
    throw new InvalidGitHubPathError(what, original)
  }
}

/** Validates a repo-relative path and encodes it per segment. */
function encodePath(path: string, what: string): string {
  if (!path || path.startsWith('/') || path.includes('\\') || path.includes('%') || CONTROL.test(path)) {
    throw new InvalidGitHubPathError(what, path)
  }
  const segments = path.split('/')
  if (segments.some((seg) => seg === '' || seg === '.' || seg === '..')) throw new InvalidGitHubPathError(what, path)
  return safeEncode(segments, what, path)
}

function encodeRef(ref: string): string {
  if (!ref || ref === '.' || ref === '..' || ref.includes('\\') || CONTROL.test(ref)) throw new InvalidGitHubPathError('ref', ref)
  return safeEncode([ref], 'ref', ref)
}

/** Final guard: the URL must stay on the expected host and under the expected path prefix. */
function assertUrl(url: string, origin: string, prefix: string): string {
  const u = new URL(url)
  if (u.origin !== origin || !u.pathname.startsWith(prefix)) throw new InvalidGitHubPathError('URL', url)
  return url
}

export const GITHUB_API = 'https://api.github.com'
const STAR_HISTORY_PER_PAGE = 30
/** The endpoint's own page cap: 100 pages x 30 weeks. */
const STAR_HISTORY_MAX_PAGES = 100
export const GITHUB_RAW = 'https://raw.githubusercontent.com'
const SEARCH_CAP = 1000
const PER_PAGE = 100
const SEARCH_QUERY = 'q=topic:payload-plugin+fork:true&sort=updated&order=desc'

/** The search URL's query string for a GitHub search expression (spaces become `+`, like the web UI). */
export const searchQueryString = (query: string) => `q=${encodeURIComponent(query.trim()).replace(/%20/g, '+').replace(/%3A/gi, ':')}&sort=updated&order=desc`

export function createGitHubClient(opts: { fetch: FetchFn; token?: string; now?: () => Date }): GitHubClient {
  const now = opts.now ?? (() => new Date())
  const apiHeaders: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  }
  if (opts.token) apiHeaders.Authorization = `Bearer ${opts.token}`
  let quota: GitHubQuota | null = null

  function noteQuota(res: Response): void {
    if (res.headers.get('x-ratelimit-resource') === 'search') return
    const remaining = res.headers.get('x-ratelimit-remaining')
    const limit = res.headers.get('x-ratelimit-limit')
    const reset = res.headers.get('x-ratelimit-reset')
    if (remaining === null || limit === null || reset === null) return
    quota = { remaining: Number(remaining), limit: Number(limit), resetAt: new Date(Number(reset) * 1000).toISOString() }
  }

  /** null on 404; RateLimitError on a rate limit; HttpError on any other non-2xx. */
  async function request(url: string, headers?: Record<string, string>): Promise<Response | null> {
    const res = await opts.fetch(url, headers ? { headers } : undefined)
    if (headers) noteQuota(res)
    const resetAt = rateLimitResetAt(res, now())
    if (resetAt) throw new RateLimitError('github', resetAt)
    if (res.status === 403 && /secondary rate limit/i.test(await res.text().catch(() => ''))) {
      throw new RateLimitError('github', new Date(now().getTime() + 60_000))
    }
    if (res.status === 404) return null
    if (!res.ok) throw new HttpError(res.status, url)
    return res
  }

  async function searchRepos(query: string, cap = SEARCH_CAP): Promise<SearchResult> {
    const qs = query ? searchQueryString(query) : SEARCH_QUERY
    const max = Math.min(cap, SEARCH_CAP)
    const byId = new Map<number, GitHubRepo>()
    let totalCount = 0
    let complete = true
    let fetched = 0
    for (let page = 1; fetched < max; page++) {
      const url = `${GITHUB_API}/search/repositories?${qs}&per_page=${PER_PAGE}&page=${page}`
      const res = await request(url, apiHeaders)
      if (!res) throw new HttpError(404, url)
      const body = (await res.json()) as { total_count?: number; incomplete_results?: boolean; items?: GitHubRepo[] } | null
      if (!body || typeof body !== 'object' || !Array.isArray(body.items)) {
        complete = false
        break
      }
      if (page === 1) totalCount = body.total_count ?? 0
      if (body.incomplete_results) complete = false
      // Results are sorted by "updated", so a repo can move between pages mid-pagination: dedupe by id.
      for (const repo of body.items) byId.set(repo.id, repo)
      fetched += body.items.length
      if (body.items.length < PER_PAGE) break
    }
    if (totalCount > max) complete = false
    return { repos: [...byId.values()], complete, totalCount }
  }

  return {
    get quota() {
      return quota
    },

    async searchTopicRepos() {
      return searchRepos('', SEARCH_CAP)
    },

    searchRepos,

    async getRepo({ githubId, fullName }) {
      const url = githubId
        ? `${GITHUB_API}/repositories/${Number(githubId)}`
        : assertUrl(`${GITHUB_API}/repos/${checkFullName(fullName)}`, GITHUB_API, '/repos/')
      const res = await request(url, apiHeaders)
      return res ? ((await res.json()) as GitHubRepo) : null
    },

    async getStarHistory({ githubId, fullName }, since) {
      const base = githubId
        ? `${GITHUB_API}/repositories/${Number(githubId)}`
        : assertUrl(`${GITHUB_API}/repos/${checkFullName(fullName)}`, GITHUB_API, '/repos/')
      const countRes = await request(`${base}/stargazers/count`, apiHeaders)
      if (!countRes) return null
      const count = ((await countRes.json()) as { count?: unknown } | null)?.count
      if (typeof count !== 'number') throw new HttpError(countRes.status, `${base}/stargazers/count`)
      const added: StarHistory['added'] = []
      for (let page = 1; page <= STAR_HISTORY_MAX_PAGES; page++) {
        const url = `${base}/stargazers/history?per_page=${STAR_HISTORY_PER_PAGE}&page=${page}`
        const res = await request(url, apiHeaders)
        if (!res) return null
        const weeks: unknown = await res.json()
        if (!Array.isArray(weeks)) throw new HttpError(res.status, url)
        for (const w of weeks as { week?: unknown; days?: unknown }[]) {
          if (typeof w?.week !== 'number' || !Array.isArray(w.days) || w.days.length !== 7) throw new HttpError(res.status, url)
          const start = utcDay(new Date(w.week * 1000))
          for (let i = 6; i >= 0; i--) added.push({ day: addDays(start, i), stars: Number(w.days[i]) || 0 })
        }
        if (weeks.length < STAR_HISTORY_PER_PAGE) return { count, added, reachedCreation: true }
        if (added[added.length - 1].day <= since) break
      }
      return { count, added, reachedCreation: false }
    },

    async listDirectory(fullName, dir, ref) {
      checkFullName(fullName)
      const url = assertUrl(
        `${GITHUB_API}/repos/${fullName}/contents/${encodePath(dir, 'directory')}?ref=${encodeRef(ref)}`,
        GITHUB_API,
        `/repos/${fullName}/contents/`,
      )
      const res = await request(url, apiHeaders)
      if (!res) return null
      const body: unknown = await res.json()
      return Array.isArray(body) ? (body as GitHubContent[]) : null
    },

    async lastCommitDate(fullName, path, ref) {
      checkFullName(fullName)
      const url = assertUrl(
        `${GITHUB_API}/repos/${fullName}/commits?path=${encodePath(path, 'path')}&sha=${encodeRef(ref)}&per_page=1`,
        GITHUB_API,
        `/repos/${fullName}/commits`,
      )
      const res = await request(url, apiHeaders)
      if (!res) return null
      const body: unknown = await res.json()
      const date = Array.isArray(body) ? (body[0] as { commit?: { committer?: { date?: unknown } } } | undefined)?.commit?.committer?.date : undefined
      return typeof date === 'string' ? date : null
    },

    async getRawFile(fullName, ref, path, limit = DEFAULT_RAW_LIMIT) {
      checkFullName(fullName)
      const encRef = encodeRef(ref)
      const url = assertUrl(`${GITHUB_RAW}/${fullName}/${encRef}/${encodePath(path, 'path')}`, GITHUB_RAW, `/${fullName}/${encRef}/`)
      const res = await request(url)
      if (!res) return null
      const declared = Number(res.headers.get('content-length'))
      if (limit.overflow === 'missing' && Number.isFinite(declared) && declared > limit.maxBytes) {
        await res.body?.cancel().catch(() => undefined)
        return null
      }
      const { text, truncated } = await readTextLimited(res, limit.maxBytes)
      return truncated && limit.overflow === 'missing' ? null : text
    },
  }
}
