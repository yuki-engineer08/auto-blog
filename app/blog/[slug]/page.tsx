import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MdxContent } from "@/components/mdx-content";
import { PostPager } from "@/components/post-pager";
import { RelatedPosts } from "@/components/related-posts";
import { ScrollToTopButton } from "@/components/scroll-to-top-button";
import { ShareMenu } from "@/components/share-menu";
import { StickyToc } from "@/components/sticky-toc";
import { TableOfContents } from "@/components/table-of-contents";
import { TagLink } from "@/components/tag-link";
import { ZoomableImage } from "@/components/zoomable-image";
import {
  formatLogDate,
  getAdjacentPosts,
  getPostBySlug,
  getPublishedPosts,
} from "@/lib/posts";
import { getRelatedPosts } from "@/lib/related";
import { defaultOgImage, siteUrl } from "@/lib/site";

type Props = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return getPublishedPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) return {};

  const ogImage = post.thumbnail
    ? {
        url: post.thumbnail.src,
        width: post.thumbnail.width,
        height: post.thumbnail.height,
        alt: post.title,
      }
    : { ...defaultOgImage, alt: post.title };

  const url = `${siteUrl}/blog/${post.slug}`;

  return {
    title: post.title,
    description: post.description,
    openGraph: {
      title: post.title,
      description: post.description,
      type: "article",
      url,
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
      images: [ogImage],
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const adjacent = getAdjacentPosts(post.slug);
  const related = getRelatedPosts(post);

  return (
    <div className="relative mx-auto w-full max-w-2xl">
    <StickyToc toc={post.toc} />
    <article className="w-full px-4 py-12">
      <header className="mb-10 border-b border-line pb-8">
        {post.thumbnail && (
          <ZoomableImage
            src={post.thumbnail.src}
            width={post.thumbnail.width}
            height={post.thumbnail.height}
            alt={`${post.title} のサムネイル画像`}
            triggerClassName="mb-6 block w-full"
            // 記事を開いて最初に見える画像なので、遅延させず先に読む
            priority
            className="h-auto w-full rounded-sm border border-line"
          />
        )}
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-mono text-xs text-ink-dim">
          <time dateTime={post.date} className="tracking-wide">
            {formatLogDate(post.date)}
          </time>
          {post.tags.length > 0 && (
            <ul className="flex flex-wrap gap-x-2">
              {post.tags.map((tag) => (
                <li key={tag}>
                  <TagLink tag={tag} />
                </li>
              ))}
            </ul>
          )}
        </div>
        <h1 className="mt-3 text-3xl font-black tracking-tight text-ink">
          {post.title}
        </h1>
        <p className="mt-3 text-ink-dim">{post.description}</p>
      </header>
      <TableOfContents toc={post.toc} />
      <div className="prose prose-ledger max-w-none">
        <MdxContent code={post.content} />
      </div>
      <div className="mt-10 flex flex-wrap items-center justify-center gap-3 sm:justify-between">
        <ShareMenu title={post.title} url={`${siteUrl}/blog/${post.slug}`} />
        <ScrollToTopButton />
      </div>
      <RelatedPosts posts={related} />
      <PostPager adjacent={adjacent} />
    </article>
    </div>
  );
}
