import type { PluginSummary } from "@/lib/directory/types";
import { Block } from "./Page";
import { PluginListCard } from "./PluginListCard";

export function SimilarPlugins({ plugins }: { plugins: PluginSummary[] }) {
  if (!plugins.length) return null;
  return (
    <Block id="similar-plugins" title="Similar plugins" className="mt-16 sm:mt-24">
      <div className="grid gap-x-12 md:grid-cols-2">
        {plugins.map((p) => (
          <PluginListCard key={p.slug} plugin={p} />
        ))}
      </div>
    </Block>
  );
}
