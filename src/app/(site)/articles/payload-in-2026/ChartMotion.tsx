"use client";

import { useEffect } from "react";

const DURATION = 1100;
const STAGGER = 60;

type Counter = { play: () => void; stop: () => void };

/** Sets the first number in `el` to 0, in the format it is printed in ("1.6M", "46.4K", "389"). `play` counts it up to the original text. */
function counter(el: Element, delay: number): Counter | null {
  const node = [...el.childNodes].find((n) => n.nodeType === Node.TEXT_NODE && /\d/.test(n.nodeValue ?? ""));
  const text = node?.nodeValue ?? "";
  const number = text.match(/\d[\d,]*(\.\d+)?/)?.[0];
  if (!node || !number) return null;
  const target = Number(number.replaceAll(",", ""));
  const digits = number.split(".")[1]?.length ?? 0;
  const show = (value: number) => {
    node.nodeValue = text.replace(number, value.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }));
  };
  let start = 0;
  let frame = 0;
  const tick = (now: number) => {
    const t = Math.min(Math.max((now - start) / DURATION, 0), 1);
    if (t === 1) node.nodeValue = text;
    else {
      show(target * (1 - (1 - t) ** 3));
      frame = requestAnimationFrame(tick);
    }
  };
  show(0);
  return {
    play: () => {
      start = performance.now() + delay;
      frame = requestAnimationFrame(tick);
    },
    stop: () => {
      cancelAnimationFrame(frame);
      node.nodeValue = text;
    },
  };
}

/**
 * Lets every `data-chart` on the page rise once, when the reader scrolls to it. Without scripts, with reduced motion, and for
 * charts already on screen or above it, the page stays as the server drew it.
 */
export function ChartMotion() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const counters = new Map<Element, Counter[]>();
    const seen = new IntersectionObserver(
      (entries) => {
        for (const { intersectionRatio, intersectionRect, target } of entries) {
          // Mostly on screen, or, for one taller than the screen, filling most of it.
          if (intersectionRatio < 0.6 && intersectionRect.height < innerHeight * 0.6) continue;
          seen.unobserve(target);
          target.setAttribute("data-chart", "play");
          counters.get(target)?.forEach((c) => c.play());
        }
      },
      { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6] },
    );
    const charts = [...document.querySelectorAll("[data-chart]")].filter((c) => c.getBoundingClientRect().top > innerHeight);
    for (const chart of charts) {
      chart.querySelectorAll<HTMLElement>("[data-grow]").forEach((el, i) => (el.style.animationDelay = `${i * STAGGER}ms`));
      counters.set(chart, [...chart.querySelectorAll("[data-count]")].flatMap((el, i) => counter(el, i * STAGGER) ?? []));
      chart.setAttribute("data-chart", "wait");
      seen.observe(chart);
    }
    return () => {
      seen.disconnect();
      counters.forEach((list) => list.forEach((c) => c.stop()));
      charts.forEach((c) => c.setAttribute("data-chart", ""));
    };
  }, []);
  return null;
}
