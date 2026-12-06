/**
 * 画風プリセットの決定: CLI 指定 > 条件ルール > 設定の既定値
 */
import type { ThumbnailConfig } from "./config";

export function resolvePreset(
  config: ThumbnailConfig,
  tags: string[],
  cliPreset?: string
): string {
  // 1. CLI 指定が最優先（未定義のプリセット名は入力ミスとしてエラー）
  if (cliPreset) {
    if (!config.presets[cliPreset]) {
      throw new Error(
        `Unknown style preset "${cliPreset}". Available: ${Object.keys(config.presets).join(", ")}`
      );
    }
    return cliPreset;
  }
  // 2. 条件ルールを上から評価（タグは大文字小文字を区別しない）
  const lowered = tags.map((t) => t.toLowerCase());
  for (const rule of config.rules) {
    if (rule.anyTags.some((t) => lowered.includes(t.toLowerCase()))) {
      return rule.preset;
    }
  }
  // 3. どれにも該当しなければ既定値
  return config.defaultPreset;
}
