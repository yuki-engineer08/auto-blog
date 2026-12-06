import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { composeThumbnail } from "./compose";

test("合成結果は 1200x630 の PNG（実フォント・背景は生成した単色画像）", async () => {
  const bg = await sharp({ create: { width: 800, height: 450, channels: 3, background: "#cccccc" } })
    .png()
    .toBuffer();
  const out = await composeThumbnail(bg, "テスト: Next.js 16 の記事");
  const meta = await sharp(out).metadata();
  assert.equal(meta.width, 1200);
  assert.equal(meta.height, 630);
  assert.equal(meta.format, "png");
});
