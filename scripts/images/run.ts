import { generateImageVariants } from "./make-webp";

/**
 * 画像の軽量版を作る処理の入口（`tsx scripts/images/run.ts`）。
 * velite.config.ts の `complete` が、別のプロセスとして起動する。
 * 同じプロセスでsharpを読み込むと、veliteの中にあるsharpと衝突してビルドが壊れるため。
 */
generateImageVariants().catch((err) => {
  console.error(err);
  process.exit(1);
});
