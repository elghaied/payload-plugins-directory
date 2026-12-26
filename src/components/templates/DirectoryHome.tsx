"use client";

import type { ComponentProps } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { WIDE } from "@/components/Page";
import { PluginDirectory } from "@/components/PluginDirectory";
import type { CategoryOption } from "@/lib/directory/filters";
import type { TemplateSummary } from "@/lib/templates/types";
import { cn } from "@/lib/utils";
import { TemplateDirectory } from "./TemplateDirectory";

type Props = ComponentProps<typeof PluginDirectory> & {
  templates: TemplateSummary[];
  templateCategories: CategoryOption[];
};

export function DirectoryHome({ plugins, metadata, categories, tags, templates, templateCategories, banner }: Props) {
  const showTemplates = useSearchParams().get("type") === "templates";
  // The headline is the switch. Real links; switching drops every other parameter.
  const tab = (href: string, label: string, count: number, active: boolean) => (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn("whitespace-nowrap rounded outline-offset-8 transition-colors", active ? "text-foreground" : "text-foreground/50 hover:text-foreground")}
    >
      {label}
      <span className="ml-[0.25em] align-top text-[0.3em] font-medium leading-[1.6] tracking-normal">{count}</span>
    </Link>
  );
  return (
    <div className="pb-20 pt-8 sm:pb-28 sm:pt-14">
      <nav aria-label="Directory type" className={cn(WIDE, "title-xl flex flex-wrap gap-x-[0.4em]")}>
        {tab("/", "Plugins", metadata.totalCount, !showTemplates)}
        {tab("/?type=templates", "Templates", templates.length, showTemplates)}
      </nav>
      {showTemplates ? (
        <TemplateDirectory templates={templates} categories={templateCategories} banner={banner} />
      ) : (
        <PluginDirectory plugins={plugins} metadata={metadata} categories={categories} tags={tags} banner={banner} />
      )}
    </div>
  );
}
