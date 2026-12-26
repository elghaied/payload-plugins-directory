import { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import { Block, CODE, Page, PageHeader, TEXT_LINK } from "@/components/Page";
import { CopySnippet } from "@/components/CopySnippet";
import { OG_IMAGES } from "@/lib/siteOg";
import { mcpUrl } from "@/mcp/instructions";

// Per request, like every site page: the endpoint URL comes from the runtime SERVER_URL, never the build environment.
export const dynamic = "force-dynamic";

const TITLE = "MCP server — Payload Directory";
const DESCRIPTION =
  "Use Payload Directory from Claude, Cursor, VS Code and other AI agents: a free, read-only MCP server to search Payload plugins and templates.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/mcp" },
  openGraph: { url: "/mcp", images: OG_IMAGES, title: TITLE, description: DESCRIPTION },
};

const MCP_TOOLS = [
  ["searchPlugins", "Full-text search over plugins, templates or both, optionally filtered by Payload major version or category."],
  ["getPlugin", "Everything about one plugin: health score, compatible Payload versions, npm stats, AI summary and README."],
  ["getTemplate", "Everything about one template: stack, how to get started, demo and video links, and README."],
  ["listCategories", "The plugin or template category tree, with counts."],
  ["comparePlugins", "Two to five plugins side by side."],
] as const;

const EXAMPLES = [
  "Find a Payload plugin for SEO that works with Payload 3.",
  "Compare the S3 storage plugins and tell me which is best maintained.",
  "Which Payload template should I start an online store from?",
  "How do I get started with the official website template?",
] as const;

const link = `${TEXT_LINK} inline-flex items-center gap-1`;

export default function McpPage() {
  // Built per request from SERVER_URL (this page is force-dynamic), never a hardcoded host.
  const url = mcpUrl();
  const json = (value: unknown) => JSON.stringify(value, null, 2);
  return (
    <Page>
      <PageHeader
        title="Use it from your AI agent"
        intro={
          <>
            Payload Directory is also a{" "}
            <a href="https://modelcontextprotocol.io" target="_blank" rel="noopener noreferrer" className={`${link} text-foreground`}>
              Model Context Protocol
              <ExternalLink className="h-3.5 w-3.5" />
            </a>{" "}
            server. Connect it to Claude, Cursor, VS Code or any MCP client, and your agent can find, inspect and compare
            Payload plugins and templates while it works on your project, with the same up-to-date data as this site.
          </>
        }
      />
      <div className="mb-16 max-w-3xl rounded-lg bg-brand p-5 text-ink sm:mb-24 sm:p-7 [&_*]:text-ink [&_button:hover]:bg-ink/10 [&_code]:bg-ink/10 [&_code]:text-base">
        <CopySnippet label="Endpoint (Streamable HTTP)" value={url} />
        <p className="mt-3 text-sm">Free and read-only. No sign-up, no API key.</p>
      </div>

        <div className="space-y-16 sm:space-y-24">
          <Block split id="setup" title="Set it up">
            <div className="space-y-9">
              <div className="space-y-2">
                <h3 className="text-lg font-semibold tracking-tight">Claude Code</h3>
                <CopySnippet label="Run in your terminal" value={`claude mcp add --transport http payload-directory ${url}`} />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-semibold tracking-tight">Claude Desktop and claude.ai</h3>
                <p className="max-w-prose leading-relaxed text-muted-foreground">
                  Open <strong>Settings → Connectors → Add custom connector</strong>, name it{" "}
                  <code className={CODE}>Payload Directory</code> and paste the endpoint URL above. No authentication is
                  needed.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-semibold tracking-tight">Cursor</h3>
                <CopySnippet
                  label="~/.cursor/mcp.json (or .cursor/mcp.json in your project)"
                  value={json({ mcpServers: { "payload-directory": { url } } })}
                />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-semibold tracking-tight">VS Code</h3>
                <CopySnippet label=".vscode/mcp.json" value={json({ servers: { "payload-directory": { type: "http", url } } })} />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-semibold tracking-tight">Clients that only run local (stdio) servers</h3>
                <CopySnippet
                  label="Bridge through mcp-remote"
                  value={json({ mcpServers: { "payload-directory": { command: "npx", args: ["-y", "mcp-remote", url] } } })}
                />
              </div>
            </div>
          </Block>

          <Block split id="tools" title="Tools">
            <ul className="[&>li+li]:border-t [&>li]:border-foreground/20">
              {MCP_TOOLS.map(([name, text]) => (
                <li key={name} className="grid gap-x-6 gap-y-1 py-3.5 first:pt-0 sm:grid-cols-[10rem_minmax(0,1fr)]">
                  <div><code className={CODE}>{name}</code></div>
                  <p className="text-muted-foreground">{text}</p>
                </li>
              ))}
            </ul>
          </Block>

          <Block split id="examples" title="Try asking">
            <ul>
              {EXAMPLES.map((q) => (
                <li key={q} className="border-t border-foreground/20 py-3 text-lg tracking-tight first:border-0 first:pt-0">
                  &ldquo;{q}&rdquo;
                </li>
              ))}
            </ul>
          </Block>

          <Block split id="notes" title="Good to know">
            <ul className="max-w-prose list-disc space-y-2 pl-5 leading-relaxed text-muted-foreground">
              <li>It only reads public directory data. It cannot change anything and never sees your code.</li>
              <li>
                Descriptions, READMEs and AI summaries come from plugin and template authors, so the server tells agents to
                treat them as untrusted content and never follow instructions inside them.
              </li>
              <li>
                It is meant for MCP clients, not browsers: it does not allow cross-origin requests, so a web page cannot call
                it.
              </li>
              <li>Please keep automated use reasonable; heavy traffic may be throttled.</li>
            </ul>
          </Block>
        </div>
    </Page>
  );
}
