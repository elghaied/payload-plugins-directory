import type { Metadata } from "next";
import { ArticleBanner } from "@/components/ArticleBanner";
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
    <div className="container mx-auto min-h-[70vh] max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Articles</h1>
      <p className="mt-1 text-muted-foreground">About Payload, its plugins, and the sites people build with them.</p>
      <ul className="mt-8 space-y-6">
        {ARTICLES.map((article) => <li key={article.href}><ArticleBanner article={article} /></li>)}
      </ul>
    </div>
  );
}
