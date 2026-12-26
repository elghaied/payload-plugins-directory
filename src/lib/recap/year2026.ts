// A closed year: these facts were checked against the linked official notes, npm and GitHub on Dec 26, 2026.

const release = (version: string) => `https://github.com/payloadcms/payload/releases/tag/${version}`
const POSTS = 'https://payloadcms.com/posts'
const BETA_POST = `${POSTS}/blog/payload-4-beta-redesigned-admin-tanstack-mcp`
const BETA_UPDATE = `${POSTS}/releases/new-in-payload-40-beta-background-uploads-mcp-oauth-and-more`
const DOCS = 'https://payloadcms.com/docs/beta'
const UPGRADE = `${DOCS}/migration-guide/v4`
const SECURITY_POST = `${POSTS}/blog/payload-security-update-available-for-3x-and-40`

/** Payload itself. Downloads compare the same week (Dec 14–20) of 2025 and 2026. */
export const PAYLOAD_NUMBERS = [
  { label: 'Payload weekly downloads', value: '1.6M', detail: 'up from 204K in the same December week of 2025' },
  { label: 'Payload GitHub stars', value: '46.4K', detail: 'up from 38.9K at the start of the year' },
  { label: 'Stable Payload releases', value: '41', detail: 'from 3.70 in January to 3.97 in December' },
]

/** npm downloads of `payload` in each full week (Sunday to Saturday) of 2026, by the week's last day. */
export const PAYLOAD_DOWNLOADS = ([
  ['2026-01-10', 194253], ['2026-01-17', 213453], ['2026-01-24', 226812], ['2026-01-31', 253123], ['2026-02-07', 255774],
  ['2026-02-14', 251351], ['2026-02-21', 232772], ['2026-02-28', 264160], ['2026-03-07', 277580], ['2026-03-14', 278334],
  ['2026-03-21', 291469], ['2026-03-28', 302951], ['2026-04-04', 316489], ['2026-04-11', 324791], ['2026-04-18', 346687],
  ['2026-04-25', 351514], ['2026-05-02', 362250], ['2026-05-09', 371744], ['2026-05-16', 402648], ['2026-05-23', 394242],
  ['2026-05-30', 394621], ['2026-06-06', 452925], ['2026-06-13', 450969], ['2026-06-20', 457077], ['2026-06-27', 462921],
  ['2026-07-04', 474574], ['2026-07-11', 533411], ['2026-07-18', 569311], ['2026-07-25', 610131], ['2026-08-01', 640851],
  ['2026-08-08', 631583], ['2026-08-15', 665735], ['2026-08-22', 699146], ['2026-08-29', 750550], ['2026-09-05', 837936],
  ['2026-09-12', 858557], ['2026-09-19', 867269], ['2026-09-26', 999556], ['2026-10-03', 1112710], ['2026-10-10', 1207508],
  ['2026-10-17', 1263559], ['2026-10-24', 1413684], ['2026-10-31', 1513754], ['2026-11-07', 1559770], ['2026-11-14', 1523907],
  ['2026-11-21', 1545340], ['2026-11-28', 1404076], ['2026-12-05', 1529651], ['2026-12-12', 1539872], ['2026-12-19', 1602601],
] as const).map(([date, value]) => ({ date, value }))

export type DatedLink = { date: string; text: string; href: string }

export const VERSION_4_DATES: DatedLink[] = [
  { date: 'Jun 9', text: 'First look at 4.0', href: `${POSTS}/blog/payload-40-admin-ui-redesign-tanstack-mcp-and-more` },
  { date: 'Oct 9', text: 'First beta released', href: release('v4.0.0-beta.0') },
  { date: 'Oct 19', text: 'Beta announced', href: BETA_POST },
  { date: 'Dec 16', text: 'Beta 15, the latest', href: release('v4.0.0-beta.15') },
]

type Feature = { title: string; text: string; href: string }

/** `image` is a real screenshot of the 4.0.0-beta.15 admin, in public/recap-2026. */
export const VERSION_4_FEATURES: { group: string; image: string; alt: string; features: Feature[] }[] = [
  {
    group: 'For editors',
    image: 'admin-media',
    alt: 'The media library of the Payload 4 admin, with uploaded pictures in a grid',
    features: [
      { title: 'Redesigned admin', text: 'A new look on a shared design system, with better focus, contrast and keyboard use.', href: BETA_POST },
      { title: 'Folders and tags', text: 'Nested folders, tags and page trees are built into the core.', href: `${DOCS}/hierarchy/overview` },
      { title: 'Better media library', text: 'Grid view, PDF and video previews, and files kept across document versions.', href: BETA_POST },
      { title: 'Background uploads', text: 'Large files upload while you work and can resume after a reload.', href: BETA_UPDATE },
      { title: 'Originals are kept', text: 'Crop an image again later: the first file stays untouched.', href: BETA_UPDATE },
      { title: 'Who changed what', text: 'Every document records who created it and who edited it last.', href: `${UPGRADE}#authorship-is-now-enabled-by-default` },
    ],
  },
  {
    group: 'For AI tools',
    image: 'admin-ai',
    alt: 'The Payload 4 admin page where you write instructions for AI tools about one collection',
    features: [
      { title: 'Rebuilt MCP plugin', text: 'AI tools read and edit your content. Local development needs no API key.', href: `${DOCS}/plugins/mcp` },
      { title: 'Sign in with OAuth', text: 'Assistants log in as a real user, and you choose who may connect.', href: BETA_UPDATE },
      { title: 'Instructions for AI', text: 'Tell assistants how to write for each collection, from the admin.', href: `${DOCS}/configuration/llm-instructions` },
      { title: 'A skill in the package', text: 'Coding agents read guidance that matches your installed version.', href: `${DOCS}/getting-started/ai-tooling` },
      { title: 'Files through MCP', text: 'Assistants can add images and other files, not only text.', href: `${DOCS}/plugins/mcp` },
      { title: 'Command line for agents', text: 'Every Payload command can answer in JSON that scripts and agents can read.', href: `${DOCS}/configuration/cli` },
    ],
  },
  {
    group: 'For developers',
    image: 'admin-versions',
    alt: 'Two versions of a page compared side by side in the Payload 4 admin',
    features: [
      { title: 'Upgrade codemods', text: 'A command makes many of the code changes from version 3, alone or with an AI agent.', href: UPGRADE },
      { title: 'Safer by default', text: 'Server code now follows your access rules unless you opt out.', href: `${UPGRADE}#overrideaccess-now-defaults-to-false-on-local-api-operations` },
      { title: 'Versions by default', text: 'Every collection and global keeps its history without setup.', href: `${UPGRADE}#versions-are-now-enabled-by-default-for-all-collections-and-globals` },
      { title: 'File transformers', text: 'Resize or convert files on upload, or when someone asks for them.', href: `${DOCS}/upload/transformers` },
      { title: 'Cache Components', text: 'Works with the new caching model of Next.js.', href: BETA_UPDATE },
      { title: 'Refresh tokens', text: 'Logins can be renewed without asking for the password again.', href: BETA_UPDATE },
    ],
  },
]

/** Payload inside Figma Make, from Figma's announcement and help pages. */
export const FIGMA = {
  announcement: 'https://www.figma.com/blog/websites-with-payload-in-figma/',
  help: 'https://help.figma.com/hc/en-us/articles/32640822050199-Add-a-backend-to-a-functional-prototype-or-web-app',
  // One of the example prompts on the help page.
  prompt: 'Build a restaurant website with an editable menu using Payload CMS. Seed a realistic opening menu and food images.',
  parts: ['The website', 'An admin panel', 'A database', 'File storage', 'User login', 'APIs'],
  facts: [
    { title: 'Who can use it', text: 'All Figma plans, rolling out since October 15.' },
    { title: 'Hosting', text: 'Figma hosts it, in the eastern United States for now. Free during the beta.' },
    { title: 'Your code', text: 'The Payload and Next.js code is in the project, and you can take it out of Figma.' },
    { title: 'Not there yet', text: 'Connecting a Payload project in Make to GitHub.' },
    { title: 'Still open source', text: 'Payload joined Figma in June 2025. You can still host it yourself.' },
  ],
}

export const TANSTACK_DATES: DatedLink[] = [
  { date: 'May 28', text: 'The admin stops depending on Next.js', href: 'https://github.com/payloadcms/payload/pull/16763' },
  { date: 'Jul 2', text: 'The TanStack Start adapter is merged', href: 'https://github.com/payloadcms/payload/pull/16139' },
  { date: 'Oct 9', text: 'Both adapters ship in the first beta', href: release('v4.0.0-beta.0') },
  { date: 'Oct 13', text: 'TanStack Start 1.0 is stable', href: 'https://tanstack.com/blog/tanstack-start-1-0' },
  { date: 'Oct 16', text: 'Payload moves to it in beta 2', href: release('v4.0.0-beta.2') },
]

const PULL = 'https://github.com/payloadcms/payload/pull'
const EXAMPLES = 'https://github.com/payloadcms/payload/tree/main/examples'

/** How Payload 4 is split up, from the pull requests that introduced the framework adapters. */
export const ADAPTERS = {
  quote: 'The plan was never to support Next.js exclusively.',
  source: BETA_POST,
  layers: [
    { title: 'Payload stays the same', text: 'Your content, access rules, APIs and every admin screen live in shared packages, with one version for all frameworks.', href: `${PULL}/16803` },
    { title: 'A small adapter connects it', text: 'It gives Payload what only the framework knows: links and pages, cookies, redirects and the page layout.', href: `${PULL}/16840` },
    { title: 'The framework is your choice', text: 'Next.js and TanStack Start have an adapter today. The rules for writing one are public, so other React frameworks can follow.', href: `${PULL}/16753` },
  ],
  examples: [
    { name: 'Astro', href: `${EXAMPLES}/astro` },
    { name: 'Remix', href: `${EXAMPLES}/remix` },
  ],
}

/** The two frameworks Payload 4 has an adapter for. Downloads are for Dec 13–19, 2026. */
export const FRAMEWORKS = [
  { label: 'Status', next: 'Stable in version 3, beta in version 4', tanstack: 'Beta, version 4 only' },
  { label: 'Package', next: '@payloadcms/next', tanstack: '@payloadcms/tanstack-start' },
  { label: 'Version 4 needs', next: 'Next.js 16.4.5 or newer', tanstack: 'TanStack Start 1.169.1 and Vite 8, or newer' },
  { label: 'Official starters', next: 'Blank, website, ecommerce, Cloudflare', tanstack: 'Blank, Cloudflare' },
  { label: 'Weekly downloads', next: '1.44M', tanstack: '25.9K' },
]

/** What Payload officially supports, from the version 4 docs and packages. `logo` is a file in public/recap-2026/logos; `added` is new in 2026. */
export const WORKS_WITH: { title: string; href: string; items: { name: string; logo?: string; added?: true }[] }[] = [
  { title: 'Frameworks', href: `${DOCS}/getting-started/installation`, items: [{ name: 'TanStack Start', logo: 'tanstack', added: true }, { name: 'Next.js', logo: 'nextjs' }] },
  { title: 'Design', href: FIGMA.help, items: [{ name: 'Figma Make', logo: 'figma', added: true }] },
  {
    title: 'AI tools', href: `${DOCS}/plugins/mcp`,
    items: [
      { name: 'Claude Code', logo: 'claude-code' },
      { name: 'Codex', logo: 'codex' },
      { name: 'Cursor', logo: 'cursor' },
      { name: 'VS Code', logo: 'vscode' },
      { name: 'Other MCP clients', logo: 'mcp' },
    ],
  },
  {
    title: 'Databases', href: `${DOCS}/database/overview`,
    items: [
      { name: 'Postgres', logo: 'postgres' },
      { name: 'MongoDB', logo: 'mongodb' },
      { name: 'SQLite', logo: 'sqlite' },
      { name: 'Cloudflare D1', logo: 'cloudflare' },
      { name: 'Vercel Postgres', logo: 'vercel' },
      { name: 'Amazon DocumentDB', logo: 'aws' },
      { name: 'Azure Cosmos DB', logo: 'azure' },
    ],
  },
  {
    title: 'File storage', href: `${DOCS}/upload/storage-adapters`,
    items: [
      { name: 'Amazon S3', logo: 'aws' },
      { name: 'Cloudflare R2', logo: 'cloudflare' },
      { name: 'Google Cloud Storage', logo: 'google-cloud' },
      { name: 'Azure Blob Storage', logo: 'azure' },
      { name: 'Vercel Blob', logo: 'vercel' },
    ],
  },
  {
    title: 'Hosting', href: `${DOCS}/production/deployment`,
    items: [
      { name: 'Vercel', logo: 'vercel' },
      { name: 'Cloudflare Workers', logo: 'cloudflare-workers' },
      { name: 'Netlify', logo: 'netlify' },
      { name: 'AWS', logo: 'aws' },
      { name: 'DigitalOcean', logo: 'digitalocean' },
      { name: 'SST', logo: 'sst' },
      { name: 'Docker', logo: 'docker' },
    ],
  },
  {
    title: 'Live preview', href: `${DOCS}/live-preview/client`,
    items: [
      { name: 'React', logo: 'react' },
      { name: 'Vue', logo: 'vue' },
      { name: 'Any other frontend' },
    ],
  },
  {
    title: 'Email', href: `${DOCS}/email/overview`,
    items: [
      { name: 'Resend', logo: 'resend' },
      { name: 'Nodemailer (SMTP)' },
    ],
  },
  {
    title: 'Services', href: `${DOCS}/plugins/overview`,
    items: [
      { name: 'Stripe', logo: 'stripe' },
      { name: 'Sentry', logo: 'sentry' },
      { name: 'Redis', logo: 'redis' },
    ],
  },
]

export const VERSION_3_FEATURES: (DatedLink & { version: string })[] = [
  { version: '3.71', date: 'Jan 13', text: 'Import joins the import/export plugin', href: release('v3.71.0') },
  { version: '3.72', date: 'Jan 16', text: 'Publish each language on its own (experimental)', href: release('v3.72.0') },
  { version: '3.73', date: 'Jan 23', text: 'Next.js 16 support', href: release('v3.73.0') },
  { version: '3.74', date: 'Jan 30', text: 'Large files upload straight to Cloudflare R2', href: release('v3.74.0') },
  { version: '3.78', date: 'Feb 27', text: 'Trash and the MCP plugin become stable; dashboard widgets get editable fields', href: release('v3.78.0') },
  { version: '3.83', date: 'Apr 15', text: 'Bigger plugin API, and new projects can install a skill for coding agents', href: release('v3.83.0') },
  { version: '3.84', date: 'Apr 22', text: 'Forms accept file uploads, and shop prices follow each language’s format', href: release('v3.84.0') },
  { version: '3.85', date: 'May 26', text: 'The import/export plugin becomes stable', href: release('v3.85.0') },
  { version: '3.86', date: 'Jul 10', text: 'Forms can be translated, and bulk delete can be switched off', href: release('v3.86.0') },
  { version: '3.87', date: 'Jul 31', text: 'Uploads to Azure can be larger than 5\u00a0GB', href: release('v3.87.0') },
  { version: '3.90', date: 'Sep 18', text: 'Critical security fixes', href: SECURITY_POST },
  { version: '3.97', date: 'Dec 16', text: 'Critical security fixes: update if you have not', href: release('v3.97.0') },
]

/** Community plugins first published in 2026, picked from those with the most stars or downloads. */
export const NOTABLE_PLUGINS = [
  '1127884946-root', // payload-better-auth
  '1127989065-root', // payload-puck
  '1219456689-root', // payload-better-editor
  '1177993877-payload-plugin-comments',
  '1157211530-root', // payload-reserve
  '1296456147-payload-theme',
  '1139180096-root', // payload-enhanced-sidebar
  '1142833666-root', // payload-media-gallery
  '1254944928-root', // payload-plugin-openapi
]

/** Community repositories by GitHub stars gained from Jan 1 to Dec 26, 2026; `slug` is one of their listed plugins. */
export const STAR_CLIMBERS = [
  { slug: '829724738-root', repository: 'ashbuilds/payload-ai', gained: 198 },
  { slug: '944322391-payload-auth', repository: 'payload-auth/payload-auth', gained: 123 },
  { slug: '821717323-root', repository: 'GeorgeHulpoi/payload-totp', gained: 56 },
  { slug: '896429498-root', repository: 'jhb-software/payload-plugins', gained: 46 },
  { slug: '888484677-abac', repository: 'shefing/payload-tools', gained: 43 },
]
