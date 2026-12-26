'use client'

import Link from 'next/link'
import { Page, PageHeader } from '@/components/Page'
import { Button } from '@/components/ui/button'

/** Boundary for any (site) page that throws while rendering: a plain explanation and a way forward. */
export default function SiteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Page>
      <PageHeader title="This page could not be displayed" intro="Something went wrong while building it. Try again, or go back to the directory." />
      <div className="flex gap-3">
        <Button onClick={() => reset()}>Try again</Button>
        <Button variant="outline" asChild>
          <Link href="/">Browse plugins</Link>
        </Button>
      </div>
    </Page>
  )
}
