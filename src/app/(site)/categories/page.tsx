import type { Metadata } from "next";
import Link from "next/link";
import { getCategoryIndex } from "@/lib/directory/taxonomy";
import { UNCATEGORIZED } from "@/lib/directory/filters";
import { categoryFilterHref, categoryHref, TEMPLATES_HOME_HREF } from "@/lib/taxonomy/links";
import { Page, PageHeader } from "@/components/Page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Categories — Payload Directory",
  description:
    "Browse Payload CMS plugins by category: storage, authentication, SEO, ecommerce, forms, search, localization, admin UI, AI and more.",
  alternates: { canonical: "/categories" },
};

export default async function CategoriesPage() {
  const options = await getCategoryIndex();
  const topLevel = options.filter((o) => o.depth === 0);

  return (
    <Page>
      <PageHeader
        title="Categories"
        intro={
          <>
            Every listed plugin, grouped by what it does. Looking for a starter project?{" "}
            <Link href={TEMPLATES_HOME_HREF} className="text-foreground underline underline-offset-4">See the templates</Link>.
          </>
        }
      />
      <div className="grid gap-x-12 gap-y-10 md:grid-cols-2">
        {topLevel.map((cat) => {
          const children = options.filter((o) => o.depth === 1 && o.path.startsWith(`${cat.path}/`));
          return (
            <section key={cat.slug} className="border-t-2 border-foreground pt-4">
              <h2 className="title-md">
                <Link href={categoryHref(cat.path)} className="flex items-baseline justify-between gap-4 underline-offset-4 hover:underline">
                  {cat.title}
                  <span className="font-medium tabular-nums tracking-normal text-muted-foreground">{cat.count}</span>
                </Link>
              </h2>
              {children.length > 0 && (
                <ul className="mt-3">
                  {children.map((child) => (
                    <li key={child.slug}>
                      <Link href={categoryHref(child.path)} className="flex items-baseline justify-between gap-4 py-1.5 underline-offset-4 hover:underline">
                        {child.title}
                        <span className="text-sm tabular-nums text-muted-foreground">{child.count}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
      <p className="mt-12 text-muted-foreground">
        Plugins not categorised yet are listed under{" "}
        <Link href={categoryFilterHref(UNCATEGORIZED)} className="text-foreground underline underline-offset-4">Uncategorized</Link>.
      </p>
    </Page>
  );
}
