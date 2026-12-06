/**
 * サムネイル生成の本体ロジック: 対象記事の読み込み -> キャッシュ/上限判定 -> 生成 -> 保存 -> frontmatter 書き込み。
 * Gemini・合成・待機・ログはすべて依存注入なので、テストでは実 API を呼ばずに検証できる。
 */
import * as fs from "fs";
import * as path from "path";
import type { ThumbnailConfig } from "./config";
import { readArticleMeta, setThumbnail } from "./frontmatter";
import { buildPrompt } from "./prompt";
import { resolvePreset } from "./style";
import { generateWithRetry, GeminiError, type ImageGenerator, type Sleep } from "./gemini";

/** 利用者の入力ミス（存在しない slug 等）。CLI は非0で終了する */
export class UserInputError extends Error {}

export const THUMBNAIL_FILE = "thumbnail.png";
export const THUMBNAIL_REF = `./${THUMBNAIL_FILE}`;

export type ArticleAction = "generate" | "writeback-only" | "skip";

/**
 * 記事1件の処理方針を決める純関数（Gemini 呼び出しより前に行うキャッシュ判定）。
 * - force 指定時のみ再生成
 * - frontmatter 設定済み -> スキップ
 * - thumbnail.png が既にあり frontmatter 未設定 -> 書き込みのみ
 */
export function decideAction(input: {
  hasThumbnailField: boolean;
  pngExists: boolean;
  force: boolean;
}): { action: ArticleAction; reason: string } {
  if (input.force) return { action: "generate", reason: "--force" };
  if (input.hasThumbnailField) return { action: "skip", reason: "thumbnail は設定済み" };
  if (input.pngExists) {
    return { action: "writeback-only", reason: "thumbnail.png が既に存在（frontmatter のみ書き込み）" };
  }
  return { action: "generate", reason: "thumbnail 未設定" };
}

export type ResultStatus = "generated" | "written-back" | "skipped" | "failed" | "over-limit";

export interface ArticleResult {
  slug: string;
  status: ResultStatus;
  reason: string;
}

export interface Logger {
  info: (msg: string) => void;
  warn: (msg: string) => void;
}

export interface RunOptions {
  slugs: string[];
  force: boolean;
  /** CLI で個別指定された画風プリセット */
  preset?: string;
  contentDir: string;
  config: ThumbnailConfig;
  /** Gemini クライアント。null は API キー未設定を表す */
  generate: ImageGenerator | null;
  /** 背景画像にタイトルを合成する関数 */
  compose: (background: Buffer, title: string) => Promise<Buffer>;
  modelId: string;
  apiKey?: string;
  sleep?: Sleep;
  delaysMs?: number[];
  log: Logger;
}

export async function runThumbnail(opts: RunOptions): Promise<ArticleResult[]> {
  const { log } = opts;
  if (opts.slugs.length === 0) throw new UserInputError("slug が指定されていません");

  // 入力検証: すべての slug の index.mdx が存在することを先に確認する
  const mdxPathOf = (slug: string) => path.join(opts.contentDir, slug, "index.mdx");
  for (const slug of opts.slugs) {
    if (slug.includes("/") || slug.includes("\\") || slug.includes("..")) {
      throw new UserInputError(`不正な slug です: ${slug}`);
    }
    if (!fs.existsSync(mdxPathOf(slug))) {
      throw new UserInputError(`記事が見つかりません: ${mdxPathOf(slug)}`);
    }
  }
  if (opts.preset && !opts.config.presets[opts.preset]) {
    throw new UserInputError(
      `未定義の画風プリセットです: ${opts.preset}（利用可能: ${Object.keys(opts.config.presets).join(", ")}）`
    );
  }

  const results: ArticleResult[] = [];
  let generatedCount = 0;
  const limit = opts.config.maxGenerationsPerRun;
  // 重複指定の slug は1回だけ処理する
  for (const slug of [...new Set(opts.slugs)]) {
    const mdxPath = mdxPathOf(slug);
    const pngPath = path.join(opts.contentDir, slug, THUMBNAIL_FILE);
    const raw = fs.readFileSync(mdxPath, "utf-8");
    const meta = readArticleMeta(raw);

    // 1) キャッシュ判定（Gemini 呼び出しより前）
    const decision = decideAction({
      hasThumbnailField: meta.hasThumbnail,
      pngExists: fs.existsSync(pngPath),
      force: opts.force,
    });

    if (decision.action === "skip") {
      results.push({ slug, status: "skipped", reason: decision.reason });
      continue;
    }
    if (decision.action === "writeback-only") {
      fs.writeFileSync(mdxPath, setThumbnail(raw, THUMBNAIL_REF));
      results.push({ slug, status: "written-back", reason: decision.reason });
      continue;
    }

    // 2) 上限判定（Gemini 呼び出しより前）
    if (generatedCount >= limit) {
      const reason = `1回の実行の生成上限(${limit}枚)を超えたため未生成`;
      log.warn(`${slug}: ${reason}`);
      results.push({ slug, status: "over-limit", reason });
      continue;
    }

    // 3) キー未設定は Gemini 側の理由としてサムネなしで続行
    if (!opts.generate) {
      const reason = "GEMINI_API_KEY が未設定のためサムネなしで続行";
      log.warn(`${slug}: ${reason}`);
      results.push({ slug, status: "failed", reason });
      continue;
    }

    // 4) 画風決定 -> プロンプト -> Gemini（リトライ付き）
    const presetId = resolvePreset(opts.config, meta.tags, opts.preset);
    const prompt = buildPrompt({
      title: meta.title,
      description: meta.description,
      preset: opts.config.presets[presetId],
    });
    log.info(`${slug}: 生成開始 (model=${opts.modelId}, style=${presetId})`);
    generatedCount++; // 失敗しても1回分として数える（課金の上限を守る）
    let background: Buffer;
    try {
      background = await generateWithRetry(opts.generate, prompt, {
        sleep: opts.sleep,
        delaysMs: opts.delaysMs,
        apiKey: opts.apiKey,
        onRetry: (attempt, waitMs, message) =>
          log.warn(`${slug}: Gemini 呼び出し失敗、${waitMs}ms 後にリトライ (${attempt}回目): ${message}`),
      });
    } catch (err) {
      if (!(err instanceof GeminiError)) throw err;
      const reason = `Gemini 生成に失敗したためサムネなしで続行: ${err.message}`;
      log.warn(`${slug}: ${reason}`);
      results.push({ slug, status: "failed", reason });
      continue;
    }

    // 5) 合成 -> 保存（PNG を先に書き、最後に frontmatter を更新する）
    const finalPng = await opts.compose(background, meta.title);
    fs.writeFileSync(pngPath, finalPng);
    fs.writeFileSync(mdxPath, setThumbnail(raw, THUMBNAIL_REF));
    results.push({ slug, status: "generated", reason: `${THUMBNAIL_FILE} を生成 (style=${presetId})` });
  }
  return results;
}

const LABELS: Record<ResultStatus, string> = {
  generated: "生成した",
  "written-back": "frontmatter書き込みのみ",
  skipped: "スキップ",
  failed: "失敗（サムネなしで続行）",
  "over-limit": "上限超過（未生成）",
};

/** 実行サマリの文字列を作る */
export function formatSummary(results: ArticleResult[]): string {
  const lines = ["", "=== サムネイル生成サマリ ==="];
  for (const r of results) lines.push(`[${LABELS[r.status]}] ${r.slug} - ${r.reason}`);
  return lines.join("\n");
}
