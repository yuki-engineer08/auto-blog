/**
 * 記事 MDX の frontmatter の読み取りと、`thumbnail` 行のみのテキスト操作による書き込み。
 * gray-matter の stringify は既存の書式を崩すため使わない。
 */
import matter from "gray-matter";

export interface ArticleMeta {
  title: string;
  description: string;
  tags: string[];
  /** frontmatter に thumbnail が設定されているか（空文字は未設定扱い） */
  hasThumbnail: boolean;
}

/** 生テキストから title / description / tags / thumbnail の有無を読む */
export function readArticleMeta(raw: string): ArticleMeta {
  const { data } = matter(raw);
  const tags = Array.isArray(data.tags) ? data.tags.map((t: unknown) => String(t)) : [];
  return {
    title: typeof data.title === "string" ? data.title : "",
    description: typeof data.description === "string" ? data.description.trim() : "",
    tags,
    hasThumbnail: typeof data.thumbnail === "string" && data.thumbnail.trim() !== "",
  };
}

/**
 * frontmatter に `thumbnail: <value>` を設定した新しいテキストを返す。
 * 既に thumbnail 行があれば置換、無ければ閉じ `---` の直前に挿入する。
 * それ以外のバイトは一切変更しない（改行コードは既存ファイルに合わせる）。
 */
export function setThumbnail(raw: string, value: string): string {
  // 先頭が `---` + 改行でなければ frontmatter が無いので不正
  const open = /^---[ \t]*(\r?\n)/.exec(raw);
  if (!open) throw new Error("frontmatter block not found");
  const eol = open[1];
  const bodyStart = open[0].length;

  // 閉じ `---` 行を探す
  const closeRe = /^---[ \t]*(?:\r?\n|$)/gm;
  closeRe.lastIndex = bodyStart;
  const close = closeRe.exec(raw);
  if (!close) throw new Error("frontmatter closing delimiter not found");
  const closeStart = close.index;

  const block = raw.slice(bodyStart, closeStart);
  const line = `thumbnail: ${value}`;
  const existing = /^thumbnail:[^\r\n]*/m.exec(block);
  if (existing) {
    const s = bodyStart + existing.index;
    return raw.slice(0, s) + line + raw.slice(s + existing[0].length);
  }
  return raw.slice(0, closeStart) + line + eol + raw.slice(closeStart);
}
