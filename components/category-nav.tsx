import Link from "next/link";
import { categories, getCategoryCounts, type CategoryId } from "@/lib/categories";
import { getPublishedPosts } from "@/lib/posts";

type CategoryNavProps = {
  /** 選択中のカテゴリ。トップ（すべて）のときは undefined */
  current?: CategoryId;
};

/**
 * 記事一覧の上に置く、カテゴリの切り替え。「すべて」はトップページ、
 * 各カテゴリは `/category/{id}` へのリンク。画面が狭いときは折り返して表示する。
 */
export function CategoryNav({ current }: CategoryNavProps) {
  const counts = getCategoryCounts();
  const total = getPublishedPosts().length;

  const items = [
    { href: "/", label: "すべて", count: total, active: current === undefined },
    ...categories.map((category) => ({
      href: `/category/${category.id}`,
      label: category.label,
      count: counts[category.id],
      active: current === category.id,
    })),
  ];

  return (
    <nav aria-label="カテゴリ" className="mt-10">
      <ul className="flex flex-wrap gap-1.5 sm:gap-2">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={
                item.active
                  ? "inline-flex min-h-10 items-center gap-1.5 border border-signal bg-signal px-2.5 py-2 sm:px-3.5 text-sm font-bold text-paper"
                  : "inline-flex min-h-10 items-center gap-1.5 border border-line px-2.5 py-2 sm:px-3.5 text-sm text-ink transition hover:border-signal hover:text-signal"
              }
            >
              {item.label}
              <span className="font-mono text-xs opacity-70">{item.count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
