"use client";

import { useMemo, useState } from "react";
import { PostCard, type PostCardItem } from "@/components/post-card";

export type FeedPost = PostCardItem & {
  /** カテゴリ（`lib/categories.ts` の id） */
  category: string;
  /** 「人気」の並び順に使う表示回数（`lib/popular.ts`） */
  views: number;
};

export type FeedCategory = {
  id: string;
  label: string;
};

type HomeFeedProps = {
  posts: FeedPost[];
  categories: FeedCategory[];
};

type SortMode = "new" | "popular";

/** 最初に表示する記事数（PCの3列で3行）。「もっと見る」で同じ数ずつ増やす */
const PAGE_SIZE = 9;

const pillBase =
  "rounded-full border px-4 py-2 text-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal";

/**
 * トップページの記事一覧。「新着」「人気」の切り替えと、カテゴリの絞り込みを、
 * ページを読み込み直さずに行う。
 * - 新着: 日付の新しい順（左上が最新）
 * - 人気: `lib/popular.ts` の表示回数が多い順（同じなら新しい順）
 */
export function HomeFeed({ posts, categories }: HomeFeedProps) {
  const [sort, setSort] = useState<SortMode>("new");
  const [category, setCategory] = useState<string>("all");
  const [visible, setVisible] = useState(PAGE_SIZE);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: posts.length };
    for (const post of posts) map[post.category] = (map[post.category] ?? 0) + 1;
    return map;
  }, [posts]);

  const shown = useMemo(() => {
    const filtered =
      category === "all" ? posts : posts.filter((post) => post.category === category);
    return [...filtered].sort((a, b) => {
      if (sort === "popular" && a.views !== b.views) return b.views - a.views;
      return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
    });
  }, [posts, sort, category]);

  const visiblePosts = shown.slice(0, visible);
  const remaining = shown.length - visiblePosts.length;

  function changeSort(next: SortMode) {
    setSort(next);
    setVisible(PAGE_SIZE);
  }

  function changeCategory(next: string) {
    setCategory(next);
    setVisible(PAGE_SIZE);
  }

  return (
    <div className="mt-8">
      <div role="group" aria-label="並び順" className="flex flex-wrap gap-2">
        {(
          [
            ["new", "新着"],
            ["popular", "人気"],
          ] as const
        ).map(([mode, label]) => (
          <button
            key={mode}
            type="button"
            aria-pressed={sort === mode}
            onClick={() => changeSort(mode)}
            className={`${pillBase} min-h-10 px-6 font-bold ${
              sort === mode
                ? "border-ink bg-ink text-paper"
                : "border-line text-ink hover:border-signal hover:text-signal"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div role="group" aria-label="カテゴリ" className="mt-3 flex flex-wrap gap-1.5 sm:gap-2">
        {[{ id: "all", label: "すべて" }, ...categories].map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={category === item.id}
            onClick={() => changeCategory(item.id)}
            className={`${pillBase} min-h-9 px-2.5 py-1.5 sm:px-3 ${
              category === item.id
                ? "border-signal bg-signal font-bold text-paper"
                : "border-line text-ink-dim hover:border-signal hover:text-signal"
            }`}
          >
            {item.label}
            <span className="ml-1.5 font-mono text-xs opacity-70">{counts[item.id] ?? 0}</span>
          </button>
        ))}
      </div>

      {visiblePosts.length === 0 ? (
        <p className="mt-10 font-mono text-sm text-ink-dim">このカテゴリの記事はまだありません</p>
      ) : (
        <ul className="mt-6 grid gap-x-6 gap-y-9 sm:grid-cols-2 xl:grid-cols-3">
          {visiblePosts.map((post) => (
            <li key={post.slug}>
              <PostCard post={post} />
            </li>
          ))}
        </ul>
      )}

      {remaining > 0 && (
        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={() => setVisible((n) => n + PAGE_SIZE)}
            className="min-h-11 rounded-full border border-line px-8 text-sm font-bold text-ink transition hover:border-signal hover:text-signal"
          >
            もっと見る（残り{remaining}件）
          </button>
        </div>
      )}
    </div>
  );
}
