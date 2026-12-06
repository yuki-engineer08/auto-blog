/**
 * サムネイル生成 CLI。
 *
 * Usage:
 *   npm run thumbnail -- <slug> [<slug> ...] [--force] [--style <preset>]
 *
 * 機能の ON/OFF は thumbnail.config.json の `enabled`（false の間は何もせず終了コード0）。
 * 環境変数: GEMINI_API_KEY（必須だが未設定でも終了コード0でサムネなし続行）、GEMINI_IMAGE_MODEL（任意）
 * 終了コード: 入力ミス（存在しない slug 等）は 1、Gemini 起因の失敗のみなら 0。
 */
import * as path from "path";
import { isThumbnailEnabled, loadConfig } from "./config";
import { composeThumbnail } from "./compose";
import {
  createGeminiGenerator,
  redactSecrets,
  resolveModelId,
} from "./gemini";
import { parseArgs } from "./args";
import { formatSummary, runThumbnail, type Logger } from "./run";

async function main(): Promise<void> {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || undefined;
  const inActions = process.env.GITHUB_ACTIONS === "true";
  // 警告は通常ログに出し、Actions 上では警告アノテーションとしても残す。キー文字列は伏せ字にする
  const log: Logger = {
    info: (m) => console.log(redactSecrets(m, apiKey)),
    warn: (m) => {
      const safe = redactSecrets(m, apiKey);
      console.warn(`WARN: ${safe}`);
      if (inActions) console.log(`::warning::${safe.replace(/\r?\n/g, " ")}`);
    },
  };

  const config = loadConfig();
  // 機能が OFF のときは Gemini を呼ばず（課金なし）、何も変更せず正常終了する
  if (!isThumbnailEnabled(config)) {
    log.info("サムネイル自動生成は無効です（scripts/thumbnail/thumbnail.config.json の enabled が false）。何もせず終了します。");
    return;
  }

  const { slugs, force, preset } = parseArgs(process.argv.slice(2));
  const modelId = resolveModelId();
  log.info(`Gemini model: ${modelId}`);

  const results = await runThumbnail({
    slugs,
    force,
    preset,
    contentDir: path.join(process.cwd(), "content", "blog"),
    config,
    generate: apiKey ? createGeminiGenerator({ apiKey, model: modelId }) : null,
    compose: composeThumbnail,
    modelId,
    apiKey,
    log,
  });
  console.log(formatSummary(results));
}

main().catch((err: unknown) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const msg = redactSecrets(err instanceof Error ? err.message : String(err), apiKey);
  console.error(`Error: ${msg}`);
  process.exit(1);
});
