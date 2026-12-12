import { getPublishedPosts, type Post } from "@/lib/posts";

/**
 * トップページのカテゴリ切り替え（絞り込み）の定義。
 *
 * 記事（frontmatter）には手を入れず、ここで記事をカテゴリに振り分ける。
 * - 1記事は必ず1カテゴリに属する。
 * - 振り分けは `categoryBySlug` に書いた記事が優先され、書いていない記事（新しい記事）は
 *   タグから自動で決まる（`fallbackCategory`）。タグでの自動判定と違うカテゴリにしたい
 *   記事だけ、`categoryBySlug` に追記する。
 */

export type CategoryId = "tech" | "ai" | "career";

export type Category = {
  id: CategoryId;
  /** 画面に表示する名前 */
  label: string;
  /** カテゴリページの説明文 */
  description: string;
};

/** 表示順どおりに並べる */
export const categories: Category[] = [
  {
    id: "tech",
    label: "技術",
    description: "SQL・データベース・AWS・Next.jsなど、技術の解説と構築の記録。",
  },
  {
    id: "ai",
    label: "AI活用",
    description: "Claude Codeなど、AIを使った開発や、AIとの付き合い方の記録。",
  },
  {
    id: "career",
    label: "キャリア",
    description: "介護士からエンジニアへ。転職や、介護士時代の話。",
  },
];

/**
 * 記事slugごとのカテゴリ（既存記事の振り分け）。
 * ここに書いた記事が、タグからの自動判定より優先される。
 */
export const categoryBySlug: Record<string, CategoryId> = {
  "2026-06-22-why-caregiver-learns-aws": "career",
  "2026-06-23-aws-saa-pass-as-caregiver": "career",
  "2026-06-24-caregiver-built-ai-team-with-claude-code": "ai",
  "2026-06-25-caregiver-built-cicd-with-terraform": "tech",
  "2026-06-26-cloudfront-403-url-rewrite": "tech",
  "2026-06-27-caregiver-built-ai-accident-report-tool": "ai",
  "2026-06-30-caregiver-honest-review-claude-code": "ai",
  "2026-07-08-caregiver-aws-claude-real-cost": "tech",
  "2026-07-14-qiita-zenn-auto-crosspost": "tech",
  "2026-07-27-spec-md-practical-guide": "ai",
  "2026-08-11-unity-game-japanese-translation-mod-ai-agent": "ai",
  "2026-10-22-vrchat-avatar-optimization": "ai",
  "2026-12-06-caregiver-to-in-house-se-first-week": "career",
  "2026-12-11-sql-beginner-course": "tech",
};

/**
 * `categoryBySlug` に書いていない記事のカテゴリを、タグから決める。
 * `career` タグがあればキャリア、`claude-code` / `ai` タグがあればAI活用、それ以外は技術。
 */
function fallbackCategory(tags: string[]): CategoryId {
  if (tags.includes("career")) return "career";
  if (tags.includes("claude-code") || tags.includes("ai")) return "ai";
  return "tech";
}

export function getCategoryOfPost(post: Pick<Post, "slug" | "tags">): CategoryId {
  return categoryBySlug[post.slug] ?? fallbackCategory(post.tags);
}

export function getCategory(id: string): Category | undefined {
  return categories.find((category) => category.id === id);
}

/** 指定カテゴリの公開済み記事を、日付の新しい順で返す。 */
export function getPostsByCategory(id: CategoryId): Post[] {
  return getPublishedPosts().filter((post) => getCategoryOfPost(post) === id);
}

/** 各カテゴリの公開済み記事数。 */
export function getCategoryCounts(): Record<CategoryId, number> {
  const counts: Record<CategoryId, number> = { tech: 0, ai: 0, career: 0 };
  for (const post of getPublishedPosts()) {
    counts[getCategoryOfPost(post)] += 1;
  }
  return counts;
}
