import Link from "next/link";
import { BrandMark } from "./BrandMark";
import { WIDE } from "./Page";
import { cn } from "@/lib/utils";

/** All URLs are relative or fixed external repos. `plain` links are not pages of the app router. */
const GROUPS: { title: string; links: { href: string; label: string; external?: boolean; plain?: boolean }[] }[] = [
  {
    title: "Browse",
    links: [
      { href: "/", label: "Plugins" },
      { href: "/?type=templates", label: "Templates" },
      { href: "/categories", label: "Categories" },
      { href: "/trending", label: "Trending" },
      { href: "/search", label: "Search" },
    ],
  },
  {
    title: "Read",
    links: [
      { href: "/articles", label: "Articles" },
      { href: "/stats", label: "Stats" },
      { href: "/mcp", label: "MCP server" },
      { href: "/about", label: "About" },
    ],
  },
  {
    title: "Follow",
    links: [
      { href: "/feed.xml", label: "RSS", plain: true },
      { href: "https://github.com/elghaied/payload-plugins-directory", label: "Directory on GitHub", external: true },
      { href: "https://github.com/payloadcms/payload", label: "Payload CMS on GitHub", external: true },
    ],
  },
];

const LINK = "text-paper/75 underline-offset-4 hover:text-paper hover:underline";

export function SiteFooter() {
  return (
    <footer className="border-t border-transparent bg-ink text-paper dark:border-border dark:bg-card">
      <div className={cn(WIDE, "grid gap-x-10 gap-y-12 py-14 sm:py-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]")}>
        <div>
          <p className="title-md">Made a plugin or a template?</p>
          <p className="mt-3 max-w-md text-paper/75">
            Add the <code className="font-mono text-[0.9em] text-paper">payload-plugin</code> or{" "}
            <code className="font-mono text-[0.9em] text-paper">payload-template</code> topic to your GitHub repository and it is found
            automatically, or send it in yourself.
          </p>
          <Link href="/submit" className="mt-6 inline-flex h-11 items-center rounded-md bg-brand px-5 font-medium text-ink transition-colors hover:bg-brand/85">
            Submit yours
          </Link>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {GROUPS.map((group) => (
            <div key={group.title}>
              <p className="font-medium">{group.title}</p>
              <ul className="mt-3 space-y-2">
                {group.links.map((l) => (
                  <li key={l.href}>
                    {l.external ? (
                      <a href={l.href} target="_blank" rel="noopener noreferrer" className={LINK}>{l.label}</a>
                    ) : l.plain ? (
                      <a href={l.href} className={LINK}>{l.label}</a>
                    ) : (
                      <Link href={l.href} className={LINK}>{l.label}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <p className="flex items-center gap-2.5 text-sm text-paper/75 lg:col-span-2">
          <BrandMark className="h-6 w-6 text-paper [--brand-amber:#ffb224]" />
          Payload Directory, an open source community project.
        </p>
      </div>
    </footer>
  );
}
