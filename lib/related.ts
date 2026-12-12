import { getCategoryOfPost } from "@/lib/categories";
import { getViewCount } from "@/lib/popular";
import { getPublishedPosts, type Post } from "@/lib/posts";

/** 記事ページの下に出す関連記事の本数 */
export const RELATED_COUNT = 3;

/** 人気順（表示回数が多い順。同じなら日付の新しい順）に並べる。 */
function byPopularity(posts: Post[]): Post[] {
  return [...posts].sort(
    (a, b) =>
      getViewCount(b.slug) - getViewCount(a.slug) ||
      (a.date < b.date ? 1 : a.date > b.date ? -1 : 0),
  );
}

/**
 * 記事ページの下に出す関連記事を、`RELATED_COUNT` 本まで返す。
 * 1. 今の記事と同じタグを持つ記事（人気順）
 * 2. 足りなければ、同じカテゴリの記事（人気順）
 * 3. それでも足りなければ、残りの記事（人気順）
 * 今の記事自体は含めない。
 */
export function getRelatedPosts(post: Post, count = RELATED_COUNT): Post[] {
  const others = getPublishedPosts().filter((p) => p.slug !== post.slug);
  const category = getCategoryOfPost(post);

  const sameTag = others.filter((p) => p.tags.some((tag) => post.tags.includes(tag)));
  const sameCategory = others.filter((p) => getCategoryOfPost(p) === category);

  const picked: Post[] = [];
  for (const group of [sameTag, sameCategory, others]) {
    for (const candidate of byPopularity(group)) {
      if (picked.length >= count) return picked;
      if (!picked.some((p) => p.slug === candidate.slug)) picked.push(candidate);
    }
  }
  return picked;
}
