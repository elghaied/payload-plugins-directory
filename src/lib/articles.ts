/** `images` are ready-made pictures in public/ (480 wide) shown beside the title. */
export type Article = { href: string; title: string; text: string; date: string; images: string[] };

/** Newest first: the first one is also the banner on the front page. */
export const ARTICLES: Article[] = [
  {
    href: "/articles/payload-in-2026",
    title: "Payload in 2026",
    text: "The version 4 beta, Payload in Figma Make, hundreds of new plugins, and the sites people built this year.",
    date: "December 2026",
    images: ["audi-revolut-f1-team", "florencia-yunis", "varmora", "sunlime", "hoofs", "raumschaft"].map((name) => `/recap-2026/${name}-480.webp`),
  },
];
