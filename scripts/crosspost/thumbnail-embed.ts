/**
 * クロスポスト先（Qiita / Zenn）でのサムネ画像の扱い。
 *
 * 設定 (scripts/thumbnail/thumbnail.config.json の crosspost) はプラットフォームごとに
 *   - "none"      : 画像を付けない（既定）
 *   - "embed-top" : 本文冒頭にサムネ画像を埋め込む
 * のどちらか。サムネの絶対URLは必ず Velite のビルド出力 (.velite/posts.json) から解決し、
 * `/blog/{slug}/{file}` 形式のURLは組み立てない。
 */
import * as fs from "fs";
import * as path from "path";

export type Platform = "qiita" | "zenn";
export type ImageMode = "none" | "embed-top";
export type CrosspostImageConfig = Record<Platform, ImageMode>;

/** 設定が読めない・不正な場合は両方とも "none"（画像なし）にフォールバックする */
export const DEFAULT_IMAGE_CONFIG: CrosspostImageConfig = { qiita: "none", zenn: "none" };

const CONFIG_PATH = path.join(__dirname, "../thumbnail/thumbnail.config.json");

/** 設定ファイルからクロスポスト先ごとの画像設定を読む */
export function loadCrosspostImageConfig(configPath: string = CONFIG_PATH): CrosspostImageConfig {
  try {
    const json = JSON.parse(fs.readFileSync(configPath, "utf-8")) as {
      crosspost?: Partial<Record<Platform, { image?: string }>>;
    };
    const pick = (p: Platform): ImageMode =>
      json.crosspost?.[p]?.image === "embed-top" ? "embed-top" : "none";
    return { qiita: pick("qiita"), zenn: pick("zenn") };
  } catch {
    return { ...DEFAULT_IMAGE_CONFIG };
  }
}

/** .velite/posts.json の記事エントリのうち、ここで必要な部分 */
export interface VelitePostLike {
  slug?: string;
  title?: string;
  thumbnail?: { src?: string } | null;
}

function loadVelitePosts(): VelitePostLike[] {
  const velitePath = path.join(process.cwd(), ".velite", "posts.json");
  if (!fs.existsSync(velitePath)) return [];
  return JSON.parse(fs.readFileSync(velitePath, "utf-8")) as VelitePostLike[];
}

/**
 * Velite ビルド出力から記事サムネの絶対URL（`{baseUrl}/static/{name}-{hash}.{ext}`）を解決する。
 * 解決できなければ undefined。
 */
export function resolveThumbnailUrl(
  slug: string,
  opts: { posts?: Array<VelitePostLike | null>; baseUrl?: string } = {}
): string | undefined {
  let posts: Array<VelitePostLike | null>;
  try {
    posts = opts.posts ?? loadVelitePosts();
  } catch {
    return undefined;
  }
  const src = posts.find((p) => p?.slug === slug)?.thumbnail?.src;
  if (!src || !src.startsWith("/static/")) return undefined;
  const base = (
    opts.baseUrl ?? process.env.SITE_BASE_URL ?? "https://YOUR_CLOUDFRONT_DOMAIN"
  ).replace(/\/$/, "");
  return `${base}${src}`;
}

/**
 * 設定に従って本文冒頭にサムネを埋め込む。
 * "none" ならそのまま返す。"embed-top" でもURLが解決できなければ警告を出して埋め込まない。
 */
export function applyThumbnailEmbed(
  body: string,
  opts: {
    mode: ImageMode;
    slug: string;
    title: string;
    posts?: Array<VelitePostLike | null>;
    baseUrl?: string;
    warn?: (msg: string) => void;
  }
): string {
  if (opts.mode !== "embed-top") return body;
  const url = resolveThumbnailUrl(opts.slug, { posts: opts.posts, baseUrl: opts.baseUrl });
  if (!url) {
    (opts.warn ?? console.warn)(
      `[crosspost] ${opts.slug}: サムネURLを .velite/posts.json から解決できないため、本文冒頭への埋め込みをスキップします`
    );
    return body;
  }
  // alt に ] が入ると Markdown が壊れるため除去する
  const alt = opts.title.replace(/[\[\]]/g, "");
  return `![${alt}](${url})\n\n${body}`;
}

/** 呼び出し側の利便用: プラットフォームの設定を読んで埋め込みを適用する */
export function applyCrosspostImage(
  platform: Platform,
  body: string,
  slug: string,
  frontmatter: Record<string, unknown>
): string {
  return applyThumbnailEmbed(body, {
    mode: loadCrosspostImageConfig()[platform],
    slug,
    title: typeof frontmatter.title === "string" ? frontmatter.title : slug,
  });
}
