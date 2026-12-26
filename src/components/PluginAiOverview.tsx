import { Sparkles } from "lucide-react";
import { Block } from "@/components/Page";

export type PluginAiOverviewProps = {
  summary?: string;
  features: string[];
  useCases: string[];
  generated: boolean;
  /** Heading overrides; templates call their third list "Good for". */
  labels?: { useCases?: string };
};

/**
 * AI summary, features and use cases (spec §5.4). Text nodes only: never dangerouslySetInnerHTML, markdown or
 * links (spec §5.3) — the strings were already cleaned server-side, this is the second wall.
 */
export function PluginAiOverview({ summary, features, useCases, generated, labels }: PluginAiOverviewProps) {
  if (!summary && features.length === 0 && useCases.length === 0) return null;
  const list = (title: string, items: string[]) => items.length > 0 && (
    <div>
      <h3 className="mb-3 font-semibold">{title}</h3>
      <ul className="space-y-2">
        {items.map((item, i) => (
          <li key={i} className="flex gap-3">
            <span aria-hidden className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <Block
      title="Overview"
      aside={generated && (
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          Summary generated from the README
        </span>
      )}
    >
      {summary && <p className="max-w-prose text-lg leading-relaxed">{summary}</p>}
      <div className="mt-8 grid gap-x-10 gap-y-8 md:grid-cols-2">
        {list("Features", features)}
        {list(labels?.useCases ?? "Use cases", useCases)}
      </div>
    </Block>
  );
}
