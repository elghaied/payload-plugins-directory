import { Metadata } from "next";
import { OG_IMAGES } from "@/lib/siteOg";
import type { ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { Block, CODE, Page, PageHeader, TEXT_LINK } from "@/components/Page";

// Per request, like every site page: absolute URLs come from the runtime SERVER_URL (metadataBase in the layout),
// never from the build environment.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About — Payload Directory",
  alternates: { canonical: "/about" },
  description:
    "Learn how the Payload Directory works, how plugins are discovered automatically from GitHub, and how to build and list your own plugin.",
  openGraph: {
    url: "/about",
    images: OG_IMAGES,
    title: "About — Payload Directory",
    description:
      "Learn how the Payload Directory works, how plugins are discovered automatically from GitHub, and how to build and list your own plugin.",
  },
};

function Steps({ steps }: { steps: { title: string; description: ReactNode }[] }) {
  return (
    <ol className="[&>li+li]:border-t [&>li]:border-foreground/20">
      {steps.map((step, i) => (
        <li key={step.title} className="flex gap-5 py-5 first:pt-0">
          <span aria-hidden className="w-8 shrink-0 text-4xl font-semibold leading-none tracking-tight tabular-nums">{i + 1}</span>
          <div>
            <h3 className="text-lg font-semibold tracking-tight">{step.title}</h3>
            <p className="mt-1 max-w-prose leading-relaxed text-muted-foreground">{step.description}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function AboutPage() {
  return (
    <Page>
      <PageHeader title="About the directory" intro="Where the plugins come from, how they are kept up to date, and how to get yours listed." />
        <div className="space-y-16 sm:space-y-24">
          {/* What is this? */}
          <Block split title="What is this?">
            <p className="max-w-prose text-lg leading-relaxed">
              The Payload Directory is a community-driven catalog that
              automatically discovers and indexes plugins for{" "}
              <a
                href="https://payloadcms.com"
                target="_blank"
                rel="noopener noreferrer"
                className={`${TEXT_LINK} inline-flex items-center gap-1`}
              >
                Payload CMS
                <ExternalLink className="h-3 w-3" />
              </a>
              . Whether you&apos;re looking for authentication, SEO, media
              handling, or any other functionality, you can browse, search, and
              compare plugins all in one place.
            </p>
          </Block>

          {/* How does it work? */}
          <Block split title="How does it work?">
            <Steps
              steps={[
                {
                  title: "Discovery",
                  description: (
                    <>
                      GitHub repositories with the{" "}
                      <code className={CODE}>
                        payload-plugin
                      </code>{" "}
                      topic are discovered automatically via the GitHub API.
                    </>
                  ),
                },
                {
                  title: "Processing",
                  description:
                    "Each repository's metadata — description, stars, forks, version compatibility, npm downloads, license, and more — is fetched and processed.",
                },
                {
                  title: "Refresh",
                  description:
                    "The directory syncs with GitHub and npm automatically several times a day, so new plugins and updates appear without any manual intervention.",
                },
                {
                  title: "Automatic listing",
                  description: (
                    <>
                      Add the{" "}
                      <code className={CODE}>
                        payload-plugin
                      </code>{" "}
                      topic to your GitHub repo and it is picked up
                      automatically. Plugins without the topic can be submitted
                      at{" "}
                      <a href="/submit" className={TEXT_LINK}>
                        /submit
                      </a>
                      .
                    </>
                  ),
                },
              ]}
            />
          </Block>

          {/* Build Your Own Plugin */}
          <Block split title="Build your own plugin">
            <p className="mb-6 max-w-prose text-lg leading-relaxed">
              Creating a Payload plugin is straightforward. Here&apos;s how to
              get started:
            </p>
            <Steps
              steps={[
                {
                  title: "Scaffold the project",
                  description: (
                    <>
                      Run{" "}
                      <code className={CODE}>
                        npx create-payload-app
                      </code>{" "}
                      (or{" "}
                      <code className={CODE}>
                        pnpx create-payload-app
                      </code>
                      ) and select the{" "}
                      <strong>&ldquo;plugin&rdquo;</strong> template when
                      prompted.
                    </>
                  ),
                },
                {
                  title: "Develop your plugin",
                  description: (
                    <>
                      Follow the{" "}
                      <a
                        href="https://payloadcms.com/docs/plugins/build-your-own"
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${TEXT_LINK} inline-flex items-center gap-1`}
                      >
                        official plugin guide
                        <ExternalLink className="h-3 w-3" />
                      </a>{" "}
                      to build and test your plugin.
                    </>
                  ),
                },
                {
                  title: "Get listed",
                  description: (
                    <>
                      Add the{" "}
                      <code className={CODE}>
                        payload-plugin
                      </code>{" "}
                      topic to your GitHub repository. The directory will
                      discover and list it automatically within 24 hours.
                    </>
                  ),
                },
              ]}
            />
          </Block>

          {/* Templates */}
          <Block split id="templates" title="Templates">
            <p className="max-w-prose text-lg leading-relaxed">
              Besides plugins, the directory lists Payload templates: complete starter projects you can scaffold or
              clone. Official templates come from the Payload repository, and repositories with the{" "}
              <code className={CODE}>payload-template</code> GitHub topic are listed
              automatically. Other community templates are added by submission (or suggested by discovery) and reviewed before
              they are listed. Have one of your own? Add the topic, or submit it at{" "}
              <a
                href="/submit"
                className={TEXT_LINK}
              >
                /submit
              </a>{" "}
              and choose &ldquo;Template&rdquo;.
            </p>
          </Block>

          {/* Use with your agent: the full guide lives on /mcp; #mcp stays for older links. */}
          <Block split id="mcp" title="Use with your agent">
            <p className="max-w-prose text-lg leading-relaxed">
              The directory is also a free, read-only MCP server, so Claude, Cursor, VS Code and other AI agents can search
              plugins and templates while they work on your project. Setup for each client is on the{" "}
              <a
                href="/mcp"
                className={TEXT_LINK}
              >
                MCP page
              </a>
              .
            </p>
          </Block>

          {/* Open Source */}
          <Block split title="Open source">
            <p className="max-w-prose text-lg leading-relaxed">
              This project is fully open source. Contributions, bug reports, and
              feature requests are welcome on{" "}
              <a
                href="https://github.com/elghaied/payload-plugins-directory"
                target="_blank"
                rel="noopener noreferrer"
                className={`${TEXT_LINK} inline-flex items-center gap-1`}
              >
                GitHub
                <ExternalLink className="h-3 w-3" />
              </a>
              .
            </p>
          </Block>
        </div>
    </Page>
  );
}
