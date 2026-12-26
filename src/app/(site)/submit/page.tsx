import type { Metadata } from 'next'
import { Page, PageHeader } from '@/components/Page'
import { requireMaintainer } from '@/lib/auth/current'
import { SubmitForm } from './SubmitForm'

// Per request and signed-in only: never cached or indexed. Absolute URLs come from metadataBase (getServerURL() in the layout).
export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Submit a plugin or template — Payload Directory',
  alternates: { canonical: '/submit' },
  robots: { index: false, follow: false },
}

export default async function SubmitPage({ searchParams }: { searchParams: Promise<{ type?: string | string[] }> }) {
  const { type } = await searchParams
  const defaultKind = type === 'templates' ? 'template' : 'plugin'
  const maintainer = await requireMaintainer(defaultKind === 'template' ? '/submit?type=templates' : '/submit')
  return (
    <Page>
        <PageHeader title="Submit a plugin or template" intro={<>
          Signed in as <span className="font-medium text-foreground">@{maintainer.login}</span>. Repositories tagged with the{' '}
          <code className="font-mono text-[0.9em]">payload-plugin</code> or <code className="font-mono text-[0.9em]">payload-template</code> GitHub
          topic are found automatically; use this form for anything we missed.
        </>} />
        <div className="max-w-2xl">
            <SubmitForm defaultKind={defaultKind} />
        </div>
    </Page>
  )
}
