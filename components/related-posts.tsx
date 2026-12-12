import { PostCard } from "@/components/post-card";
import type { Post } from "@/lib/posts";

/** 記事ページの末尾に出す「関連記事」。トップと同じカード型で並べる。 */
export function RelatedPosts({ posts }: { posts: Post[] }) {
  if (posts.length === 0) return null;

  return (
    <section aria-label="関連記事" className="mt-12 border-t border-line pt-8">
      <h2 className="mb-5 border-l-4 border-signal pl-3 text-base font-bold text-ink">
        関連記事
      </h2>
      <ul className="grid grid-cols-1 gap-6 sm:grid-cols-3">
        {posts.map((post) => (
          <li key={post.slug}>
            <PostCard
              post={{
                slug: post.slug,
                title: post.title,
                date: post.date,
                thumbnail: post.thumbnail,
              }}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
