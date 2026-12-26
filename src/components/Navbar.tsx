"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, Search, X } from "lucide-react"
import { BrandMark } from "./BrandMark"
import { AccountMenu } from "./AccountMenu"
import { ModeToggle } from "./mode-toggler"
import { WIDE } from "./Page"
import { NAV_LINKS, isActiveLink } from "./navLinks"
import { cn } from "@/lib/utils"

const ICON =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

export function Navbar() {
  const pathname = usePathname()
  // The page the menu was opened on: following a link closes it without an effect.
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn !== null && openOn === pathname

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpenOn(null) }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  return (
    <header className="sticky top-0 z-30 w-full bg-background">
      <div className={cn(WIDE, "flex h-16 items-center justify-between gap-4")}>
        <Link href="/" aria-label="Payload Directory home" className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
          <BrandMark />
          <span className="whitespace-nowrap">Payload Directory</span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-6 lg:flex">
          {NAV_LINKS.map(({ href, label }) => {
            const active = isActiveLink(href, pathname)
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn("border-b-2 py-1 text-[0.9375rem] transition-colors", active ? "border-brand font-medium" : "border-transparent text-muted-foreground hover:text-foreground")}
              >
                {label}
              </Link>
            )
          })}
        </nav>

        <div className="flex items-center gap-1">
          <Link href="/search" className={ICON} aria-label="Search" title="Search">
            <Search className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
          </Link>
          <div className="hidden sm:block"><ModeToggle /></div>
          <div className="mx-1"><AccountMenu /></div>
          <Link href="/submit" className="hidden h-9 items-center rounded-md bg-primary px-3.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/85 lg:flex">
            Submit
          </Link>
          <button
            type="button"
            className={cn(ICON, "cursor-pointer lg:hidden")}
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpenOn(open ? null : pathname)}
          >
            {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div id="site-menu" hidden={!open} className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b-2 border-foreground bg-background lg:hidden">
        <nav aria-label="Menu" className={cn(WIDE, "pb-6")}>
          <ul>
            {[...NAV_LINKS, { href: "/submit", label: "Submit" }].map(({ href, label }) => {
              const active = isActiveLink(href, pathname)
              return (
                <li key={href} className="border-t">
                  <Link
                    href={href}
                    onClick={() => setOpenOn(null)}
                    aria-current={active ? "page" : undefined}
                    className="flex items-center justify-between py-3 text-2xl font-semibold tracking-tight"
                  >
                    {label}
                    {active && <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-brand" />}
                  </Link>
                </li>
              )
            })}
          </ul>
          <div className="flex items-center justify-between border-t pt-4 text-muted-foreground sm:hidden">
            Light or dark <ModeToggle />
          </div>
        </nav>
      </div>
    </header>
  )
}
