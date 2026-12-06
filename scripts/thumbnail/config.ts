/**
 * サムネイル生成の設定ファイル (thumbnail.config.json) の型と読み込み処理。
 */
import * as fs from "fs";
import * as path from "path";

/** 画風プリセット1件分の定義 */
export interface StylePreset {
  /** 人間向けの表示名 */
  label: string;
  /** プロンプトに埋め込む画風の指示文（英語） */
  prompt: string;
}

/** タグ条件 → 画風プリセットの対応ルール（上から順に評価し、最初に一致したものを採用） */
export interface StyleRule {
  preset: string;
  /** いずれかのタグが記事に含まれていれば一致 */
  anyTags: string[];
}

/** クロスポスト先での画像の扱い: none=付けない / embed-top=本文冒頭に埋め込む */
export type CrosspostImageMode = "none" | "embed-top";

export interface ThumbnailConfig {
  /** 機能全体の ON/OFF。false の間は CLI が Gemini を一切呼ばず何もせず終了する（未指定は true 扱い） */
  enabled?: boolean;
  defaultPreset: string;
  /** 1回の実行で生成する枚数の上限 */
  maxGenerationsPerRun: number;
  presets: Record<string, StylePreset>;
  rules: StyleRule[];
  crosspost: {
    qiita: { image: CrosspostImageMode };
    zenn: { image: CrosspostImageMode };
  };
}

/** 設定ファイルの既定パス */
export const DEFAULT_CONFIG_PATH = path.join(__dirname, "thumbnail.config.json");

/** 設定ファイルを読み込み、最低限の整合性を検証して返す */
export function loadConfig(configPath: string = DEFAULT_CONFIG_PATH): ThumbnailConfig {
  const config = JSON.parse(fs.readFileSync(configPath, "utf-8")) as ThumbnailConfig;
  if (!config.presets?.[config.defaultPreset]) {
    throw new Error(`defaultPreset "${config.defaultPreset}" is not defined in presets`);
  }
  for (const rule of config.rules ?? []) {
    if (!config.presets[rule.preset]) {
      throw new Error(`rule refers to unknown preset "${rule.preset}"`);
    }
  }
  if (!(config.maxGenerationsPerRun >= 0)) {
    throw new Error("maxGenerationsPerRun must be a non-negative number");
  }
  return config;
}

/** サムネ生成機能が有効か。`enabled` が false のときだけ無効（未指定は有効） */
export function isThumbnailEnabled(config: Pick<ThumbnailConfig, "enabled">): boolean {
  return config.enabled !== false;
}
