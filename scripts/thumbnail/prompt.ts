/**
 * 背景画像生成用のプロンプト組み立て。
 * 日本語タイトルはモデルに描かせず自前で合成するため、「文字を入れない」指示を必ず含める。
 */
import type { StylePreset } from "./config";

/** 文字を入れない旨の指示（日英併記。テストでも参照する） */
export const NO_TEXT_INSTRUCTION =
  "画像内に文字・ロゴ・記号的なテキスト・数字・透かしを一切入れないこと。" +
  " Absolutely NO text, letters, numbers, logos, symbols resembling writing, captions or watermarks anywhere in the image.";

export function buildPrompt(input: {
  title: string;
  description: string;
  preset: StylePreset;
}): string {
  return [
    "Create a wide 16:9 background image for a blog article thumbnail.",
    `Article title (for theme reference only, never draw it): ${input.title}`,
    `Article summary: ${input.description}`,
    `Visual style: ${input.preset.prompt}`,
    "Composition: leave calm, uncluttered areas because a title will be overlaid on the image later; avoid strong high-contrast details across the center.",
    NO_TEXT_INSTRUCTION,
  ].join("\n");
}
