import { mkdir, readdir, stat, readFile, writeFile } from "node:fs/promises";
import { join, relative, extname } from "node:path";
import sharp from "sharp";
import {
  SOURCE_EXTENSION,
  WEBP_QUALITY,
  variantPath,
  variantWidths,
  type ImageInfo,
} from "../../lib/image-variants";

/**
 * 画像を軽くするための、ビルド時の処理。
 * `public/static`（veliteが書き出した記事の画像）と `public/images`（手動で置いた画像）にある
 * PNG・JPGそれぞれに、幅違いのWebP（400/800/1200px。ヘッダーとプロフィールは別の幅）を
 * 同じフォルダに横に作る。元の画像は消さず、名前もそのまま残す
 * （og:imageと、Qiita・Zennへの投稿が、元の画像のパスを使うため）。
 *
 * あわせて、各画像の幅・高さと作ったWebPの幅を `.velite/images.json` に書き出す。
 * 画像の部品（components/responsive-image.tsx）が、srcset と width/height を作るのに使う。
 *
 * velite.config.ts の `complete` から呼ばれるので、`npm run dev` でも `npm run build` でも動く。
 * WebPがすでにあり、元画像より新しければ作り直さない。
 */

const ROOT = process.cwd();
/** 画像を探すフォルダ（public からの相対パスが、サイト上のパスになる） */
const PUBLIC_DIRS = ["static", "images"];
const MANIFEST_PATH = join(ROOT, ".velite", "images.json");
/** 同時に処理するファイル数（4MB台のPNGを一度に開きすぎないため） */
const CONCURRENCY = 4;

async function listImages(dir: string): Promise<string[]> {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return []; // フォルダがまだ無いときは何もしない
  }
  const files: string[] = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await listImages(full)));
    else if (SOURCE_EXTENSION.test(extname(entry.name))) files.push(full);
  }
  return files;
}

async function isFresh(output: string, sourceMtimeMs: number): Promise<boolean> {
  try {
    return (await stat(output)).mtimeMs >= sourceMtimeMs;
  } catch {
    return false;
  }
}

/** 1枚の画像について、WebPを作り、manifestに載せる情報を返す */
async function processImage(file: string): Promise<[string, ImageInfo] | null> {
  const sitePath = "/" + relative(join(ROOT, "public"), file).split("\\").join("/");
  const source = sharp(file);
  const meta = await source.metadata();
  if (!meta.width || !meta.height) return null;
  // EXIFで90度回転する画像は、見た目の幅と高さが入れ替わる
  const rotated = (meta.orientation ?? 1) >= 5;
  const width = rotated ? meta.height : meta.width;
  const height = rotated ? meta.width : meta.height;

  const widths = variantWidths(sitePath, width);
  const sourceMtime = (await stat(file)).mtimeMs;
  for (const w of widths) {
    const output = join(ROOT, "public", variantPath(sitePath, w));
    if (await isFresh(output, sourceMtime)) continue;
    await sharp(file)
      .rotate() // EXIFの向きを反映
      .resize({ width: w, withoutEnlargement: true })
      .webp({ quality: WEBP_QUALITY })
      .toFile(output);
  }
  return [sitePath, { width, height, variants: widths }];
}

export async function generateImageVariants(): Promise<void> {
  const begin = performance.now();
  const files = (
    await Promise.all(PUBLIC_DIRS.map((dir) => listImages(join(ROOT, "public", dir))))
  ).flat();

  const manifest: Record<string, ImageInfo> = {};
  const queue = [...files];
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      for (let file = queue.shift(); file; file = queue.shift()) {
        try {
          const entry = await processImage(file);
          if (entry) manifest[entry[0]] = entry[1];
        } catch (err) {
          // 1枚の失敗でビルドは止めない（その画像は元のまま表示される）
          console.warn(`[images] WebP作成に失敗: ${file}`, err);
        }
      }
    }),
  );

  // 同じ内容なら書き直さない（devの再読み込みを無駄に起こさないため）
  const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => (a < b ? -1 : 1)));
  const json = JSON.stringify(sorted, null, 1) + "\n";
  let previous = "";
  try {
    previous = await readFile(MANIFEST_PATH, "utf8");
  } catch {}
  if (previous !== json) {
    await mkdir(join(ROOT, ".velite"), { recursive: true });
    await writeFile(MANIFEST_PATH, json);
  }
  console.log(
    `[images] ${files.length}枚の画像を確認（${Math.round(performance.now() - begin)}ms）`,
  );
}
