import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categories, getCategory, getPostsByCategory } from "@/lib/categories";
import { PostList } from "@/components/post-list";
import { CategoryNav } from "@/components/category-nav";
import { defaultOgImage, siteUrl } from "@/lib/site";

type Props = {
  params: Promise<{ category: string }>;
};

export function generateStaticParams() {
  return categories.map((category) => ({ category: category.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category: id } = await params;
  const category = getCategory(id);
  if (!category) return {};

  const title = `${category.label}の記事 | carexcode`;
  const description = category.description;
  const url = `${siteUrl}/category/${category.id}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      url,
      images: [defaultOgImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [defaultOgImage],
    },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { category: id } = await params;
  const category = getCategory(id);
  if (!category) notFound();

  const posts = getPostsByCategory(category.id);

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-12">
      <p className="font-mono text-xs tracking-widest text-signal">カテゴリ</p>
      <h1 className="mt-2 text-3xl font-black tracking-tight text-ink">
        {category.label}
      </h1>
      <p className="mt-3 text-ink-dim">{category.description}</p>
      <CategoryNav current={category.id} />
      {posts.length === 0 ? (
        <p className="mt-10 font-mono text-sm text-ink-dim">
          このカテゴリの記事はまだありません
        </p>
      ) : (
        <PostList posts={posts} className="mt-6" />
      )}
    </main>
  );
}
