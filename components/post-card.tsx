"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ResponsiveImage } from "@/components/responsive-image";
import { formatLogDate } from "@/lib/posts";
import { getRelativeDate, type RelativeDate } from "@/lib/relative-date";

export type PostCardItem = {
  slug: string;
  title: string;
  date: string;
  thumbnail?: {
    src: string;
    width: number;
    height: number;
  };
};

/**
 * 記事一覧のカード。サムネイルを16:9の枠に、切り取らずに全体が見える形で出し、
 * 下にタイトルと日付を置く。7日以内の記事には「NEW」の印を付ける。
 * 「5日前」のような相対表示はブラウザ側で計算する（サーバーで作ると、公開時点の
 * 表示のまま古くなるため）。計算が済むまでは、日付をそのまま表示する。
 */
export function PostCard({ post }: { post: PostCardItem }) {
  const [relative, setRelative] = useState<RelativeDate | null>(null);

  useEffect(() => {
    setRelative(getRelativeDate(post.date));
  }, [post.date]);

  return (
    <Link href={`/blog/${post.slug}`} className="group block">
      <div className="relative aspect-video overflow-hidden rounded-sm border border-line bg-white">
        {post.thumbnail ? (
          <ResponsiveImage
            src={post.thumbnail.src}
            width={post.thumbnail.width}
            height={post.thumbnail.height}
            // 1列（スマホ）= 画面幅、2列（640px〜）= 約40vw、3列（1280px〜）= 約25vw
            sizes="(min-width: 1280px) 25vw, (min-width: 640px) 40vw, 100vw"
            alt={`${post.title} のサムネイル画像`}
            className="h-full w-full object-contain"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-full w-full items-center justify-center border border-dashed border-line font-mono text-xs text-ink-dim"
          >
            画像なし
          </div>
        )}
        {relative?.isNew && (
          <span className="absolute left-2 top-2 rounded-full bg-flag px-2.5 py-0.5 font-mono text-[0.65rem] font-bold tracking-wider text-paper">
            NEW
          </span>
        )}
      </div>
      <h3 className="mt-3 line-clamp-3 text-base font-bold leading-snug text-ink transition group-hover:text-signal">
        {post.title}
      </h3>
      <time
        dateTime={post.date}
        title={formatLogDate(post.date)}
        className="mt-1.5 block font-mono text-xs text-ink-dim"
      >
        {relative ? relative.label : formatLogDate(post.date)}
      </time>
    </Link>
  );
}
