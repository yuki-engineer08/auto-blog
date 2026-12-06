/**
 * 目視確認用サンプル出力: Gemini を呼ばず、固定のグラデーション背景に
 * タイトル合成だけを行い、.thumbnail-samples/ に PNG を出力する（git 管理外）。
 */
import * as fs from "fs";
import * as path from "path";
import sharp from "sharp";
import { composeThumbnail, THUMB_HEIGHT, THUMB_WIDTH } from "./compose";

export const SAMPLE_TITLES: { name: string; title: string }[] = [
  { name: "short", title: "介護職がAWSを学ぶ理由" },
  {
    name: "long-wrap",
    title:
      "介護職の私がTerraformでCI/CDを構築した話、そして「やってよかった」と心から思えた3つの理由と、これから始める人へのアドバイス（体験談）",
  },
  {
    name: "mixed-symbols",
    title: "Next.js 16 × Velite で SSG ブログを作る：`output: export` の落とし穴と 403 対策【完全版】",
  },
];

/** 固定の背景（明るい色のグラデーション。コントラスト確保の確認にもなる） */
async function sampleBackground(): Promise<Buffer> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1408" height="768">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#9fd8ff"/>
    </linearGradient></defs>
    <rect width="1408" height="768" fill="url(#g)"/>
  </svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

export async function writeSamples(outDir: string): Promise<string[]> {
  fs.mkdirSync(outDir, { recursive: true });
  const bg = await sampleBackground();
  const written: string[] = [];
  for (const s of SAMPLE_TITLES) {
    const png = await composeThumbnail(bg, s.title);
    const out = path.join(outDir, `sample-${s.name}.png`);
    fs.writeFileSync(out, png);
    written.push(out);
  }
  return written;
}

export const SAMPLE_SIZE = { width: THUMB_WIDTH, height: THUMB_HEIGHT };
