"use client";

import type { ReactNode } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UNCATEGORIZED, visibleCategoryOptions, type CategoryOption, type TagOption } from "@/lib/directory/filters";
import { cn } from "@/lib/utils";

/** "all" is the no-filter value of every key: updateParams strips it from the URL. */
export type FilterValues = { version: string; source: string; license: string; category: string; tag: string };

type Option = { value: string; label: string; count?: number };

type Props = {
  categories: CategoryOption[];
  tags: TagOption[];
  licenses: string[];
  versions: Option[];
  sources: Option[];
  uncategorizedCount: number;
  values: FilterValues;
  onChange: (key: keyof FilterValues, value: string) => void;
  /** `sidebar`: categories as a list, beside the results; `drawer`: everything compact, for phones. */
  variant: "sidebar" | "drawer";
};

const HEADING = "mb-2 block text-sm font-semibold";

function Chips({ label, options, value, onChange }: { label: string; options: Option[]; value: string; onChange: (v: string) => void }) {
  return (
    <div role="group" aria-label={label}>
      <p className={HEADING}>{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const on = value === o.value;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? "all" : o.value)}
              className={cn(
                "min-h-9 cursor-pointer rounded-full border px-3 text-sm tabular-nums transition-colors lg:min-h-7 lg:px-2.5",
                on ? "border-foreground bg-foreground text-background" : "border-foreground/25 hover:border-foreground",
              )}
            >
              {o.label} <span className={on ? "opacity-75" : "text-muted-foreground"}>{o.count}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The trigger's text is passed explicitly: Radix otherwise leaves it blank in the server HTML. */
function Choice({ id, label, all, options, value, onChange }: { id: string; label: string; all: string; options: Option[]; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label htmlFor={id} className={HEADING}>{label}</label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id}>
          <SelectValue>{options.find((o) => o.value === value)?.label ?? all}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{all}</SelectItem>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label} {o.count !== undefined && <span className="text-muted-foreground">{o.count}</span>}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function FilterPanel({ categories, tags, licenses, versions, sources, uncategorizedCount, values, onChange, variant }: Props) {
  const used = visibleCategoryOptions(categories);
  const selected = used.find((c) => c.slug === values.category);
  const uncategorized: Option[] = uncategorizedCount > 0 ? [{ value: UNCATEGORIZED, label: "Uncategorized", count: uncategorizedCount }] : [];
  const set = (key: keyof FilterValues) => (value: string) => onChange(key, value);

  const categoryButton = (o: Option, nested = false): ReactNode => {
    const on = values.category === o.value;
    return (
      <li key={o.value}>
        <button
          type="button"
          aria-pressed={on}
          onClick={() => onChange("category", o.value)}
          className={cn(
            "flex w-full cursor-pointer items-baseline justify-between gap-3 rounded-md px-2 py-1 text-left text-[0.9375rem] transition-colors",
            nested && "pl-5 text-sm",
            on ? "bg-brand font-medium text-ink" : "hover:bg-accent",
          )}
        >
          {o.label}
          <span className={cn("text-xs tabular-nums", !on && "text-muted-foreground")}>{o.count}</span>
        </button>
      </li>
    );
  };

  return (
    <div className="space-y-6">
      {variant === "sidebar" ? (
        <div role="group" aria-label="Category">
          <p className={HEADING}>Category</p>
          <ul className="-mx-2">
            {categoryButton({ value: "all", label: "All categories" })}
            {/* Subcategories show only inside the branch that is open. */}
            {used
              .filter((c) => c.depth === 0 || (selected && c.path.split("/")[0] === selected.path.split("/")[0]))
              .map((c) => categoryButton({ value: c.slug, label: c.title, count: c.count }, c.depth > 0))}
            {uncategorized.map((o) => categoryButton(o))}
          </ul>
        </div>
      ) : (
        <Choice
          id="filter-drawer-category"
          label="Category"
          all="All categories"
          options={[...used.map((c) => ({ value: c.slug, label: `${"\u2003".repeat(c.depth)}${c.title}`, count: c.count })), ...uncategorized]}
          value={values.category}
          onChange={set("category")}
        />
      )}
      <Chips label="Payload version" options={versions} value={values.version} onChange={set("version")} />
      <Chips label="Made by" options={sources} value={values.source} onChange={set("source")} />
      {tags.length > 0 && (
        <Choice
          id={`filter-${variant}-tag`}
          label="Tag"
          all="All tags"
          options={tags.map((t) => ({ value: t.slug, label: t.title, count: t.count }))}
          value={values.tag}
          onChange={set("tag")}
        />
      )}
      <Choice
        id={`filter-${variant}-license`}
        label="License"
        all="All licenses"
        options={licenses.map((l) => ({ value: l, label: l }))}
        value={values.license}
        onChange={set("license")}
      />
    </div>
  );
}
