"use client";

import { useState } from "react";
import { PROJECT_GROUPS } from "@/lib/recap/projects2026";
import { cn } from "@/lib/utils";

const ALL = "All";
/** One big picture (four cells) and twenty small ones fill whole rows of two or three columns. */
const FIRST = 21;
const longest = Math.max(...PROJECT_GROUPS.map((g) => g.projects.length));
// One of each kind in turn, so "All" starts varied.
const mixed = Array.from({ length: longest }, (_, i) => PROJECT_GROUPS.flatMap((g) => g.projects[i] ?? [])).flat();

export function ProjectGallery() {
  const [group, setGroup] = useState(ALL);
  const [expanded, setExpanded] = useState(false);
  const projects = PROJECT_GROUPS.find((g) => g.title === group)?.projects ?? mixed;
  const limit = group === ALL && !expanded ? FIRST : projects.length;

  return (
    <div>
      <div role="group" aria-label="Kind of site" className="flex flex-wrap gap-x-5 gap-y-2 text-sm sm:text-base">
        {[{ title: ALL, projects: mixed }, ...PROJECT_GROUPS].map((g) => (
          <button
            key={g.title}
            type="button"
            aria-pressed={group === g.title}
            onClick={() => setGroup(g.title)}
            className={cn(
              "border-b-2 py-1 transition-colors",
              group === g.title ? "border-[var(--brand-amber)] text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {g.title} <span className="tabular-nums text-muted-foreground">{g.projects.length}</span>
          </button>
        ))}
      </div>
      <ul className="mt-8 grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3">
        {projects.map((p, i) => {
          const big = i === 0 && projects.length > 2;
          return (
            // Hidden ones stay in the HTML, so search engines find every link; their pictures are not loaded.
            <li key={p.url} hidden={i >= limit} className={big ? "col-span-2 lg:row-span-2" : undefined}>
              <a href={p.url} target="_blank" rel="noopener noreferrer" className="group block">
                {/* eslint-disable-next-line @next/next/no-img-element -- ready-made sizes in public/, no optimizer needed */}
                <img
                  src={`/recap-2026/${p.image}.webp`}
                  srcSet={`/recap-2026/${p.image}-480.webp 480w, /recap-2026/${p.image}.webp 960w`}
                  sizes={big ? "(min-width: 1024px) 830px, 100vw" : "(min-width: 1024px) 400px, 50vw"}
                  width={960}
                  height={600}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="aspect-[16/10] h-auto w-full rounded-md border object-cover"
                />
                <span className={cn("mt-2 block font-semibold underline-offset-4 group-hover:underline sm:mt-3", big ? "text-lg sm:text-2xl" : "text-sm sm:text-base")}>
                  {p.name}
                </span>
                <span className="block text-xs text-muted-foreground sm:text-sm">{p.description}</span>
              </a>
            </li>
          );
        })}
      </ul>
      {group === ALL && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
          className="mt-10 h-11 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          {expanded ? "Show fewer sites" : `Show all ${projects.length} sites`}
        </button>
      )}
    </div>
  );
}
