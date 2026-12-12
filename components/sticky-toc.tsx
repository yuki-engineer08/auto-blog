"use client";

import { useEffect, useState } from "react";
import type { TocItem } from "@/components/table-of-contents";

type StickyTocProps = {
  toc: TocItem[];
};

/** 見出しがこの位置（画面上端からのpx）を通り過ぎたら「いま読んでいる見出し」とみなす */
const ACTIVE_OFFSET = 120;

function collectUrls(items: TocItem[]): string[] {
  return items.flatMap((item) => [item.url, ...collectUrls(item.items)]);
}

function findHeading(url: string): HTMLElement | null {
  const raw = url.startsWith("#") ? url.slice(1) : url;
  let id = raw;
  try {
    id = decodeURIComponent(raw);
  } catch {
    // デコードできないときは、そのまま探す
  }
  return document.getElementById(id);
}

function TocList({
  items,
  depth,
  activeUrl,
}: {
  items: TocItem[];
  depth: number;
  activeUrl: string | null;
}) {
  if (items.length === 0) return null;
  return (
    <ul className={depth === 0 ? "space-y-1" : "mt-1 space-y-1 pl-3"}>
      {items.map((item) => {
        const active = item.url === activeUrl;
        return (
          <li key={item.url}>
            <a
              href={item.url}
              aria-current={active ? "location" : undefined}
              className={
                active
                  ? "block border-l-2 border-signal py-0.5 pl-3 font-bold leading-snug text-signal"
                  : "block border-l-2 border-transparent py-0.5 pl-3 leading-snug text-ink-dim transition hover:text-signal"
              }
            >
              {item.title}
            </a>
            <TocList items={item.items} depth={depth + 1} activeUrl={activeUrl} />
          </li>
        );
      })}
    </ul>
  );
}

/**
 * 広い画面（xl以上）の記事ページで、本文の右側に置く目次。
 * スクロールしても画面に付いてきて、いま読んでいる見出しを強調表示する。
 * 狭い画面では表示しない（本文の上の目次を使う）。
 */
export function StickyToc({ toc }: StickyTocProps) {
  const [activeUrl, setActiveUrl] = useState<string | null>(null);

  useEffect(() => {
    const urls = collectUrls(toc);

    const update = () => {
      let current: string | null = null;
      for (const url of urls) {
        const heading = findHeading(url);
        if (!heading) continue;
        if (heading.getBoundingClientRect().top <= ACTIVE_OFFSET) current = url;
        else break;
      }
      setActiveUrl(current);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [toc]);

  if (toc.length === 0) return null;

  return (
    <aside className="absolute left-full top-0 hidden h-full w-60 pl-8 xl:block">
      <nav
        aria-label="目次（本文の横）"
        className="sticky top-8 mt-12 max-h-[calc(100vh-4rem)] overflow-y-auto text-sm"
      >
        <p className="mb-3 font-mono text-xs tracking-widest text-ink-dim">
          目次
        </p>
        <TocList items={toc} depth={0} activeUrl={activeUrl} />
      </nav>
    </aside>
  );
}
