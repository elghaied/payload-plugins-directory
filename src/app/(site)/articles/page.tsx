import type { Metadata } from "next";
import { ArticleBanner } from "@/components/ArticleBanner";
import { Page, PageHeader } from "@/components/Page";
import { ARTICLES } from "@/lib/articles";
import { OG_IMAGES } from "@/lib/siteOg";

// Per request, like every site page: absolute URLs come from the runtime SERVER_URL.
export const dynamic = "force-dynamic";

const TITLE = "Articles — Payload Directory";
const DESCRIPTION = "Articles about Payload CMS, its plugins and templates, and the sites people build with them.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/articles" },
  openGraph: { url: "/articles", images: OG_IMAGES, title: TITLE, description: DESCRIPTION },
};

export default function ArticlesPage() {
  return (
    <Page>
      <PageHeader title="Articles" intro="About Payload, its plugins, and the sites people build with them." />
      <ul className="space-y-6">
        {ARTICLES.map((article) => <li key={article.href}><ArticleBanner article={article} /></li>)}
      </ul>
    </Page>
  );
}
