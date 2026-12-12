"use client";

import { useState } from "react";

/**
 * 記事本文（h2/h3）から自動生成した目次（TOC）を、階層を視覚的に区別して表示する。
 * 各項目のリンク先は Sprint 0 で rehype-slug が見出しに付与したアンカーID（`#id`）と一致する
 * （Veliteの `s.toc()` が同じ github-slugger アルゴリズムでURLを生成しているため）。
 */
export type TocItem = {
  title: string;
  url: string;
  items: TocItem[];
};

type TableOfContentsProps = {
  toc: TocItem[];
};

function TocList({
  items,
  depth,
  openSet,
  onToggle,
}: {
  items: TocItem[];
  depth: number;
  openSet: Set<string>;
  onToggle: (url: string) => void;
}) {
  if (items.length === 0) return null;

  if (depth > 0) {
    return (
      <ul className="pb-2 pl-5">
        {items.map((item) => (
          <li key={item.url}>
            <a
              href={item.url}
              className="flex gap-2 rounded px-2 py-1 text-xs leading-snug text-ink-dim transition hover:bg-signal/10 hover:text-signal"
            >
              <span aria-hidden className="shrink-0">
                •
              </span>
              <span>{item.title}</span>
            </a>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ul>
      {items.map((item) => {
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
                className="min-w-0 flex-1 rounded px-1 leading-snug text-ink-dim transition hover:font-bold hover:text-signal"
              >
                {item.title}
              </a>
            </div>
            {hasChildren && open && (
              <TocList
                items={item.items}
                depth={depth + 1}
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
 * 見出しが1つも無い記事では何も描画しない（呼び出し側でも空配列ガードは可能だが、
 * このコンポーネント単体でも破綻しないようにする）。
 */
export function TableOfContents({ toc }: TableOfContentsProps) {
  const [openSet, setOpenSet] = useState<Set<string>>(() => new Set());
  if (!toc || toc.length === 0) return null;

  const onToggle = (url: string) =>
    setOpenSet((prev) => {
      const next = new Set(prev);
      if (next.has(url)) next.delete(url);
      else next.add(url);
      return next;
    });

  return (
    <nav
      aria-label="目次"
      className="mb-10 rounded-md border border-line bg-paper px-5 py-4 font-mono text-sm xl:hidden"
    >
      <p className="mb-4 border-l-4 border-signal pl-3 text-base font-bold text-ink">目次</p>
      <TocList items={toc} depth={0} openSet={openSet} onToggle={onToggle} />
    </nav>
  );
}
