import Link from "next/link";
import type { Article } from "@/lib/articles";
import { cn } from "@/lib/utils";

/** One article as an amber link: wide on /articles, `compact` (pictures under the text) beside the search on the front page. */
export function ArticleBanner({ article, compact }: { article: Article; compact?: boolean }) {
  return (
    <Link
      href={article.href}
      className={cn(
        "group relative block overflow-hidden rounded-lg bg-brand text-ink outline-offset-4 focus-visible:outline-2 focus-visible:outline-foreground",
        compact && "lg:min-h-80",
      )}
    >
      <div className={cn("relative z-10 p-5 sm:p-8", compact ? "sm:w-[56%] lg:w-auto lg:p-6" : "sm:w-[56%] sm:py-14")}>
        <h2 className={cn("font-semibold leading-none tracking-[-0.045em]", compact ? "text-3xl sm:text-4xl" : "text-4xl sm:text-6xl")}>{article.title}</h2>
        <p className={cn("mt-2 text-sm sm:mt-3 sm:text-base", !compact && "sm:text-lg")}>{article.text}</p>
        <p className="mt-3 text-sm font-semibold">
          <span className="underline underline-offset-4 group-hover:decoration-2">Read the article</span>
          <span className="ml-4 font-normal">{article.date}</span>
        </p>
      </div>
      <div aria-hidden className={cn("absolute inset-y-0 right-0 hidden w-[42%] sm:block", compact && "lg:inset-x-0 lg:bottom-0 lg:top-auto lg:h-36 lg:w-auto")}>
        <div
          className={cn(
            "absolute left-0 top-1/2 grid w-[125%] -translate-y-1/2 -rotate-6 grid-cols-3 gap-2 lg:gap-3",
            compact && "lg:-left-3 lg:top-3 lg:w-[108%] lg:translate-y-0 lg:-rotate-3",
          )}
        >
          {article.images.map((src) => (
            // eslint-disable-next-line @next/next/no-img-element -- ready-made sizes in public/, no optimizer needed
            <img key={src} src={src} alt="" width={480} height={300} decoding="async" className="aspect-[16/10] w-full rounded object-cover" />
          ))}
        </div>
      </div>
    </Link>
  );
}
