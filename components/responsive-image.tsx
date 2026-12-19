import type { ImgHTMLAttributes } from "react";
import manifest from "@/.velite/images.json";
import { variantPath, type ImageInfo } from "@/lib/image-variants";
import { siteUrl } from "@/lib/site";

const images = manifest as Record<string, ImageInfo>;

/** 自サイトの絶対URL（例: OGPの画像）は、サイト内のパスに直して画像情報を探す */
function toSitePath(src: string): string {
  return src.startsWith(siteUrl) ? src.slice(siteUrl.length) : src;
}

/**
 * 画像の軽量版（WebP）を使うときの、サイト内のパスと幅の一覧を返す。
 * ビルド時に作ったWebPが無い画像（外部のURL、小さすぎる画像）は `null`。
 */
export function getVariants(src: string, widths?: number[]) {
  const path = toSitePath(src);
  const info = images[path];
  if (!info || info.variants.length === 0) return null;
  // `widths` があれば、その幅だけを使う（一覧の小さな表示で、大きい版を読まないため）。
  // 該当する幅が無いときは、作られている幅すべてを使う
  const picked = widths ? info.variants.filter((w) => widths.includes(w)) : info.variants;
  const list = picked.length > 0 ? picked : info.variants;
  return {
    info,
    list: list.map((w) => ({ width: w, url: variantPath(path, w) })),
  };
}

/** 拡大表示用に、いちばん大きいWebPのパスを返す。無ければ元の画像 */
export function getLargestSrc(src: string): string {
  const variants = getVariants(src);
  return variants ? variants.list[variants.list.length - 1].url : src;
}

type ResponsiveImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "srcSet" | "loading"> & {
  src: string;
  alt: string;
  /** 使うWebPの幅を絞る（例: 64〜80px表示の一覧は `[400]` だけ） */
  widths?: number[];
  /** 画面の最初に見える画像。遅延読み込みをやめ、先に読ませる */
  priority?: boolean;
};

/**
 * ブログの画像に共通の部品。ビルド時に作ったWebP（lib/image-variants.ts の決まり）があれば
 * `srcset` で出し、ブラウザに画面に合うサイズだけを選ばせる。
 * あわせて width/height（レイアウトのずれを防ぐ）、`loading="lazy"`、`decoding="async"` を付ける。
 * WebPが無い画像（外部のURLなど）は、元の画像をそのまま同じ属性で出す。
 * 元のPNG/JPGは残してあり、og:imageやQiita・Zennは、そちらを使う。
 */
export function ResponsiveImage({
  src,
  alt,
  widths,
  priority = false,
  sizes,
  width,
  height,
  ...rest
}: ResponsiveImageProps) {
  const variants = getVariants(src, widths);
  const loadingProps = priority
    ? ({ loading: "eager", fetchPriority: "high" } as const)
    : ({ loading: "lazy" } as const);

  if (!variants) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={alt} width={width} height={height} decoding="async" {...loadingProps} {...rest} />
    );
  }

  const { info, list } = variants;
  const largest = list[list.length - 1];
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={largest.url}
      srcSet={
        list.length > 1 ? list.map((v) => `${v.url} ${v.width}w`).join(", ") : undefined
      }
      sizes={list.length > 1 ? sizes : undefined}
      alt={alt}
      width={width ?? info.width}
      height={height ?? info.height}
      decoding="async"
      {...loadingProps}
      {...rest}
    />
  );
}
