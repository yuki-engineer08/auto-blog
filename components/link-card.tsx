import { ResponsiveImage } from "@/components/responsive-image";
import { siteUrl } from "@/lib/site";

type LinkCardProps = {
  url: string;
  title: string;
  description: string;
  image: string;
};

/**
 * 本文にURLだけを1行で置いたときのカード（lib/remark-link-card.ts が差し込む）。
 * 左にタイトル・説明・ドメイン、右に画像。ブログの外へのリンクは新しいタブで開く。
 */
export function LinkCard({ url, title, description, image }: LinkCardProps) {
  const external = !url.startsWith(siteUrl);

  return (
    <a
      href={url}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="not-prose group my-6 flex h-28 overflow-hidden rounded-xl border border-line bg-white no-underline transition hover:border-signal sm:h-32"
    >
      <span className="flex min-w-0 flex-1 flex-col justify-between gap-1 p-3 sm:p-4">
        <span className="line-clamp-2 text-sm font-bold leading-snug text-ink transition group-hover:text-signal">
          {title}
        </span>
        {description && (
          <span className="line-clamp-1 text-xs text-ink-dim">{description}</span>
        )}
        <span className="truncate font-mono text-[0.65rem] text-ink-dim">
          {new URL(url).hostname}
        </span>
      </span>
      {image && (
        // 画像はOGPのもの。自サイトの記事なら軽いWebPに、外部のサイトならそのまま出す
        <ResponsiveImage
          src={image}
          alt=""
          widths={[400]}
          className="w-1/3 shrink-0 object-cover"
        />
      )}
    </a>
  );
}
