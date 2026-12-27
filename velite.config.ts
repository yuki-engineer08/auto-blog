import { defineConfig, defineCollection, s, z } from "velite";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypePrettyCode from "rehype-pretty-code";
import { remarkMermaid } from "./lib/remark-mermaid";
import { remarkLinkCard } from "./lib/remark-link-card";
import { remarkTermNote } from "./lib/remark-term-note";
import { isScheduled } from "./lib/schedule";
import { execFile } from "node:child_process";
import { join } from "node:path";

/**
 * 本文の平文テキストを取り出すスキーマ（クライアント側の検索インデックス用）。
 * Veliteが内部的に生成する `meta.plain`（HTML/Markdown記法を除いたプレーンテキスト）を利用する。
 * `s.excerpt()` 等と同じ実装パターン（`z.custom` + `transform` で `meta` にアクセス）に倣う。
 */
const plainText = () =>
  z
    .custom<string | undefined>((value) => value === undefined || typeof value === "string")
    .transform((value, ctx) => {
      const meta = (ctx as unknown as { meta?: { plain?: string } }).meta;
      return value ?? meta?.plain ?? "";
    });

const posts = defineCollection({
  name: "Post",
  pattern: "blog/**/index.mdx",
  schema: s
    .object({
      title: s.string().max(99),
      description: s.string().max(999),
      date: s.isodate(),
      tags: s.array(s.string()),
      published: s.boolean(),
      thumbnail: s.image().optional(),
      slug: s.path(),
      metadata: s.metadata(),
      excerpt: s.excerpt(),
      content: s.mdx(),
      plain: plainText(),
      // 本文中の h2/h3 見出しから、rehype-slugと一致するアンカーID付きの階層目次を生成する
      toc: s.toc({ minDepth: 2, maxDepth: 3 }),
      qiita_id: s.string().optional(),
      // シリーズもの（連載）の記事だけ、同じ名前を付ける。付けた記事にだけ「前の記事・次の記事」を出す
      series: s.string().optional(),
    })
    .transform((data) => {
      // published: false の記事はビルド出力から除外する
      if (!data.published) return null;
      // 予約投稿: 日付が日本時間の今日より先の記事も除外する（SHOW_SCHEDULED=1 は手元の確認用）
      if (isScheduled(data.date) && process.env.SHOW_SCHEDULED !== "1") return null;
      // slugは `blog/{YYYY-MM-DD-slug}` の形なので、先頭の `blog/` を取り除く
      return {
        ...data,
        slug: data.slug.replace(/^blog\//, ""),
      };
    }),
});

export default defineConfig({
  root: "content",
  strict: true,
  output: {
    data: ".velite",
    assets: "public/static",
    base: "/static/",
    name: "[name]-[hash:6].[ext]",
    clean: true,
  },
  collections: { posts },
  // 画像を書き出したあとに、幅違いのWebPと `.velite/images.json` を作る（dev・buildの両方で動く）。
  // sharpがveliteの中のsharpと衝突するため、別のプロセスで動かす（scripts/images/run.ts）
  complete: () =>
    new Promise<void>((resolve, reject) => {
      const tsx = join(process.cwd(), "node_modules", "tsx", "dist", "cli.mjs");
      execFile(
        process.execPath,
        [tsx, join("scripts", "images", "run.ts")],
        { cwd: process.cwd() },
        (error, stdout, stderr) => {
          if (stdout.trim()) console.log(stdout.trim());
          if (error) return reject(new Error(`画像の軽量化に失敗しました\n${stderr}`));
          resolve();
        },
      );
    }),
  mdx: {
    rehypePlugins: [
      rehypeSlug,
      [
        rehypeAutolinkHeadings,
        {
          behavior: "wrap",
          properties: {
            className: ["anchor-link"],
          },
        },
      ],
      [
        rehypePrettyCode,
        {
          theme: "github-dark",
          // 背景色はテーマ側ではなくCSS側（--color-terminal）で統一して持たせる
          keepBackground: false,
        },
      ],
    ],
    remarkPlugins: [remarkMermaid, remarkLinkCard, remarkTermNote],
  },
});
