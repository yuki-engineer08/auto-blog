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
  openSet,
  onToggle,
}: {
  items: TocItem[];
  depth: number;
  activeUrl: string | null;
  openSet: Set<string>;
  onToggle: (url: string) => void;
}) {
  if (items.length === 0) return null;

  if (depth > 0) {
    return (
      <ul className="pb-2 pl-5">
        {items.map((item) => {
          const active = item.url === activeUrl;
          return (
            <li key={item.url}>
              <a
                href={item.url}
                aria-current={active ? "location" : undefined}
                className={
                  active
                    ? "flex gap-2 rounded px-2 py-1 text-xs font-bold leading-snug text-signal bg-signal/10 transition"
                    : "flex gap-2 rounded px-2 py-1 text-xs leading-snug text-ink-dim transition hover:bg-signal/10 hover:text-signal"
                }
              >
                <span aria-hidden className="shrink-0">
                  •
                </span>
                <span>{item.title}</span>
              </a>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <ul>
      {items.map((item) => {
        const active = item.url === activeUrl;
        const hasChildren = item.items.length > 0;
        const open = openSet.has(item.url);
        return (
          <li
            key={item.url}
            className="border-b border-line transition-colors hover:border-signal"
          >
            <div className="flex items-start gap-1 py-2">
              {hasChildren && (
                <button
                  type="button"
                  onClick={() => onToggle(item.url)}
                  aria-expanded={open}
                  aria-label={`${item.title}の小見出しを${open ? "閉じる" : "開く"}`}
                  className="-my-1 flex shrink-0 items-center rounded px-1.5 py-[0.4rem] text-ink-dim transition hover:bg-signal/10 hover:text-signal"
                >
                  <svg
                    aria-hidden
                    viewBox="0 0 10 10"
                    className={`h-3 w-3 fill-current transition-transform ${open ? "rotate-90" : ""}`}
                  >
                    <path d="M2 0.5 L9 5 L2 9.5 Z" />
                  </svg>
                </button>
              )}
              <a
                href={item.url}
                aria-current={active ? "location" : undefined}
                className={
                  active
                    ? "min-w-0 flex-1 rounded px-1 font-bold leading-snug text-signal bg-signal/10 transition"
                    : "min-w-0 flex-1 rounded px-1 leading-snug text-ink-dim transition hover:font-bold hover:text-signal"
                }
              >
                {item.title}
              </a>
            </div>
            {hasChildren && open && (
              <TocList
                items={item.items}
                depth={depth + 1}
                activeUrl={activeUrl}
                openSet={openSet}
                onToggle={onToggle}
              />
            )}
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
  const [openSet, setOpenSet] = useState<Set<string>>(() => new Set());

  const onToggle = (url: string) =>
    setOpenSet((prev) => {
      const next = new Set(prev);
      if (next.has(url)) next.delete(url);
      else next.add(url);
      return next;
    });

  // 読み進めて小見出しに入ったら、その親を自動で開く
  useEffect(() => {
    if (!activeUrl) return;
    const parent = toc.find((h2) => h2.items.some((h3) => h3.url === activeUrl));
    if (!parent) return;
    setOpenSet((prev) => {
      if (prev.has(parent.url)) return prev;
      const next = new Set(prev);
      next.add(parent.url);
      return next;
    });
  }, [activeUrl, toc]);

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
        <p className="mb-4 border-l-4 border-signal pl-3 text-base font-bold text-ink">
          目次
        </p>
        <TocList
          items={toc}
          depth={0}
          activeUrl={activeUrl}
          openSet={openSet}
          onToggle={onToggle}
        />
      </nav>
    </aside>
  );
}
