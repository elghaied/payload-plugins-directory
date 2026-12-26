import Link from "next/link";
import type { Article } from "@/lib/articles";

/** One article as a wide link: the newest on the front page, all of them on /articles. */
export function ArticleBanner({ article }: { article: Article }) {
  return (
    <Link
      href={article.href}
      className="group relative block overflow-hidden rounded-xl bg-[#ffb224] text-[#1c1b19] outline-offset-4 focus-visible:outline-2 focus-visible:outline-foreground"
    >
      <div className="relative z-10 px-5 py-5 sm:w-[56%] sm:px-8 sm:py-9">
        <h2 className="text-3xl font-semibold leading-none tracking-tighter sm:text-5xl">{article.title}</h2>
        <p className="mt-2 text-sm sm:mt-3 sm:text-base">{article.text}</p>
        <p className="mt-3 text-sm font-semibold sm:mt-5">
          <span className="underline underline-offset-4 group-hover:decoration-2">Read the article</span>
          <span className="ml-4 font-normal">{article.date}</span>
        </p>
      </div>
      <div aria-hidden className="absolute inset-y-0 right-0 hidden w-[42%] sm:block">
        <div className="absolute left-0 top-1/2 grid w-[125%] -translate-y-1/2 -rotate-6 grid-cols-3 gap-2 lg:gap-3">
          {article.images.map((src) => (
            // eslint-disable-next-line @next/next/no-img-element -- ready-made sizes in public/, no optimizer needed
            <img key={src} src={src} alt="" width={480} height={300} decoding="async" className="aspect-[16/10] w-full rounded object-cover" />
          ))}
        </div>
      </div>
    </Link>
  );
}
