/**
 * 画像の軽量版（WebP）の命名と、作る幅の決め方。
 * 画像を作る側（scripts/images/make-webp.ts）と、使う側（components/responsive-image.tsx）が
 * 同じ決まりを見るために、副作用のない関数だけをここに置く。
 *
 * 元の画像 `/static/foo-abc123.png` に対して、同じフォルダに
 * `/static/foo-abc123-400w.webp` `-800w.webp` `-1200w.webp` を作る（元の画像はそのまま残す）。
 */

/** 本文・サムネイルなど、ふつうの画像に作る幅 */
export const DEFAULT_WIDTHS = [400, 800, 1200];

/** 幅の決まりを変えたい画像（public/images の手動アセット） */
const PRESET_WIDTHS: Record<string, number[]> = {
  // ヘッダーのバナー（画面幅いっぱいに出る）
  "/images/header.jpg": [640, 1280, 1792],
  // プロフィール画像（80px・56pxで小さく出る）
  "/images/profile.jpg": [128, 256],
};

/** WebPの品質 */
export const WEBP_QUALITY = 80;

/** 軽量版を作る対象の拡張子（svg・gifなどは対象外） */
export const SOURCE_EXTENSION = /\.(png|jpe?g)$/i;

/** 画像1枚の情報。ビルド時に `.velite/images.json` へ書き出される */
export type ImageInfo = {
  /** 元画像の幅・高さ（px） */
  width: number;
  height: number;
  /** 作られているWebPの幅（小さい順）。小さい画像では空 */
  variants: number[];
};

/** 元画像のパス（`/static/...`）と元の幅から、作るWebPの幅を決める。元より大きい幅は作らない */
export function variantWidths(path: string, originalWidth: number): number[] {
  const preset = PRESET_WIDTHS[path];
  const base = preset ?? DEFAULT_WIDTHS;
  const widths = base.filter((w) => w <= originalWidth);
  // ふつうの画像は、元の幅が最大幅より小さいとき（例: 1000px）、元の幅のWebPも1つ作る
  const max = base[base.length - 1];
  const min = base[0];
  if (!preset && originalWidth < max && originalWidth > min && !widths.includes(originalWidth)) {
    widths.push(originalWidth);
  }
  return widths;
}

/** 元画像のパスと幅から、WebPのパスを作る（例: `/static/a.png`, 800 → `/static/a-800w.webp`） */
export function variantPath(path: string, width: number): string {
  return path.replace(SOURCE_EXTENSION, "") + `-${width}w.webp`;
}
