import { readmePreview } from './readme'
import { authorDescriptionOf, pluginTagline } from './tagline'
import type { Plugin, Repository } from '@/payload-types'
import type { PayloadMajor } from '@/lib/versions'
import { isValidPackageName } from '@/sync/packages'
import { shownVersionRange } from '@/lib/templates/links'
import type { PluginDetail, PluginSummary } from './types'

export const SUMMARY_SELECT = {
  slug: true, name: true, packageName: true, description: true, url: true, isOfficial: true,
  payloadMajors: true, healthScore: true, npm: true, repository: true,
  customTagline: true, ai: { tagline: true }, category: true, _h_tags: true,
} as const

function repoOf(doc: Plugin): Repository {
  if (typeof doc.repository !== 'object' || doc.repository === null) {
    throw new Error(`Plugin ${doc.slug} was loaded without depth >= 1`)
  }
  return doc.repository
}

export function categoryOf(doc: Plugin): { slug: string; title: string; path: string } | undefined {
  const c = doc.category
  if (!c || typeof c !== 'object') return undefined
  // Ruling F1: no silent slug fallback; the query must request _h_slugPath.
  if (!c._h_slugPath) throw new Error(`Plugin ${doc.slug}: category "${c.slug}" was loaded without _h_slugPath`)
  return { slug: c.slug, title: c.title, path: c._h_slugPath }
}

function tagsOf(doc: Plugin): { slug: string; title: string }[] {
  return (doc._h_tags ?? []).flatMap((t) => (t && typeof t === 'object' ? [{ slug: t.slug, title: t.title }] : []))
}

function aiOverviewOf(doc: Plugin): PluginDetail['ai'] {
  const summary = doc.ai?.summary?.trim() || undefined
  const features = doc.ai?.features ?? []
  const useCases = doc.ai?.useCases ?? []
  if (!summary && features.length === 0 && useCases.length === 0) return undefined
  const locks = doc.locks ?? {}
  // "Summary generated from the README" describes the summary: shown only while the summary itself is machine-written.
  const generated = Boolean(summary) && !locks.summary
  return { summary, features, useCases, generated }
}

/**
 * The name comes from someone else's package.json and is offered as a command to copy, so it must be a real npm name
 * that npm links to this repository. Compared by name: after a rename the old confirmation does not count.
 */
export function verifiedPackage(doc: Pick<Plugin, 'packageName' | 'npm'>): string | undefined {
  return isValidPackageName(doc.packageName) && doc.npm?.verifiedName === doc.packageName ? doc.packageName : undefined
}

export function toSummary(doc: Plugin): PluginSummary {
  const repo = repoOf(doc)
  const category = categoryOf(doc)
  const tags = tagsOf(doc)
  const majors = (doc.payloadMajors ?? []) as PayloadMajor[]
  return {
    slug: doc.slug,
    name: doc.name,
    packageName: doc.packageName ?? undefined,
    npmPackage: verifiedPackage(doc),
    description: pluginTagline(doc),
    owner: repo.owner,
    ownerAvatar: repo.ownerAvatar ?? '',
    url: doc.url,
    repositoryUrl: repo.url,
    collection: repo.isMonorepo ? repo.fullName.split('/')[1] : undefined,
    stars: repo.stars ?? 0,
    forks: repo.forks ?? 0,
    openIssues: repo.openIssues ?? 0,
    lastUpdate: repo.pushedAt ?? '',
    createdAt: repo.githubCreatedAt ?? '',
    // Days, not timestamps: every summary is sent to the home page.
    ...(doc.npm?.firstPublish ? { firstPublish: doc.npm.firstPublish.slice(0, 10) } : {}),
    ...(doc.npm?.lastPublish ? { lastPublish: doc.npm.lastPublish.slice(0, 10) } : {}),
    topics: repo.topics ?? [],
    isOfficial: Boolean(doc.isOfficial),
    payloadMajors: majors.length ? majors : ['unknown'],
    license: repo.license ?? null,
    isArchived: Boolean(repo.isArchived),
    weeklyDownloads: doc.npm?.weeklyDownloads ?? undefined,
    latestVersion: doc.npm?.latestVersion ?? undefined,
    unpackedSize: doc.npm?.unpackedSize ?? undefined,
    healthScore: doc.healthScore ?? undefined,
    ...(category ? { categoryPath: category.path } : {}),
    ...(tags.length ? { tags: tags.map((t) => t.slug) } : {}),
  }
}

export function toDetail(doc: Plugin): PluginDetail {
  const ai = aiOverviewOf(doc)
  const category = categoryOf(doc)
  return {
    ...toSummary(doc),
    authorDescription: authorDescriptionOf(doc.description),
    ...(doc.customTagline?.trim() ? { customTagline: doc.customTagline.trim() } : {}),
    ...(typeof doc.logo === 'object' && doc.logo?.url ? { logoUrl: doc.logo.url } : {}),
    readme: readmePreview(doc.readme),
    readmeFull: doc.readme ?? undefined,
    readmeTruncated: doc.readmeTruncated === true,
    payloadVersionRange: shownVersionRange(doc.payloadVersionRange),
    npm: doc.npm ?? undefined,
    ...(ai ? { ai } : {}),
    ...(category ? { category } : {}),
    tagList: tagsOf(doc),
  }
}
