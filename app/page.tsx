import type { Metadata } from "next";
import { getPublishedPosts, getSearchIndex } from "@/lib/posts";
import { categories, getCategoryOfPost } from "@/lib/categories";
import { getViewCount } from "@/lib/popular";
import { HomeFeed } from "@/components/home-feed";
import { ProfileCard } from "@/components/profile-card";
import { SearchBox } from "@/components/search-box";
import { defaultOgImage, siteUrl } from "@/lib/site";

const title = "記事一覧 | carexcode";
const description = "個人の技術ブログ carexcode の記事一覧。";

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    type: "website",
    url: siteUrl,
    images: [defaultOgImage],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [defaultOgImage],
  },
};

export default function Home() {
  const searchIndex = getSearchIndex();
  const feedPosts = getPublishedPosts().map((post) => ({
    slug: post.slug,
    title: post.title,
    date: post.date,
    thumbnail: post.thumbnail,
    category: getCategoryOfPost(post),
    views: getViewCount(post.slug),
  }));
  const feedCategories = categories.map(({ id, label }) => ({ id, label }));

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-12">
      <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10">
        <aside className="hidden lg:block">
          <div className="sticky top-8">
            <ProfileCard />
          </div>
        </aside>
        <div className="min-w-0">
          <p className="font-mono text-xs tracking-widest text-signal">トップページ</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-ink">
            記事一覧
          </h1>
          <SearchBox
            searchIndex={searchIndex}
            defaultView={<HomeFeed key="home-feed" posts={feedPosts} categories={feedCategories} />}
          />
        </div>
      </div>
    </main>
  );
}
