/**
 * タイトル合成: 背景画像を 1200x630 に cover リサイズし、半透明の暗いグラデーション帯と
 * 白文字のタイトル（satori で SVG 化 -> sharp で PNG 化）を重ねる。
 * フォントは同梱の Noto Sans JP（OTF）を使い、ネットワーク取得はしない。
 */
import * as fs from "fs";
import * as path from "path";
import satori from "satori";
import sharp from "sharp";
import { layoutTitle, type TitleLayout } from "./layout";

export const THUMB_WIDTH = 1200;
export const THUMB_HEIGHT = 630;
/** 左右の余白 (px) */
const PADDING_X = 80;

const FONT_PATH = path.join(__dirname, "../../assets/fonts/NotoSansJP-Bold.otf");

let fontCache: Buffer | undefined;
function loadFont(): Buffer {
  fontCache ??= fs.readFileSync(FONT_PATH);
  return fontCache;
}

/** satori に渡す文字レイヤーの要素ツリー（React 不要のプレーンオブジェクト） */
function buildOverlayTree(layout: TitleLayout) {
  const lineHeight = Math.round(layout.fontSize * 1.35);
  return {
    type: "div",
    props: {
      style: {
        width: THUMB_WIDTH,
        height: THUMB_HEIGHT,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: `0 ${PADDING_X}px`,
        // 背景の明暗に関わらず読めるよう、全面に暗いグラデーションを敷く
        backgroundImage:
          "linear-gradient(135deg, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.72) 100%)",
        color: "#ffffff",
        fontFamily: "Noto Sans JP",
        fontWeight: 700,
      },
      children: [
        // アクセントの細いバー
        {
          type: "div",
          props: {
            style: {
              width: 96,
              height: 8,
              borderRadius: 4,
              backgroundColor: "#ffffff",
              marginBottom: 32,
              opacity: 0.9,
            },
          },
        },
        // 折り返し済みの各行を1行ずつ描画（自前の折り返しを尊重するため nowrap）
        ...layout.lines.map((line) => ({
          type: "div",
          props: {
            style: {
              fontSize: layout.fontSize,
              lineHeight: `${lineHeight}px`,
              whiteSpace: "nowrap",
              textShadow: "0 2px 8px rgba(0,0,0,0.6)",
            },
            children: line,
          },
        })),
      ],
    },
  };
}

/** 背景画像（任意形式の Buffer）にタイトルを合成した 1200x630 の PNG を返す */
export async function composeThumbnail(background: Buffer, title: string): Promise<Buffer> {
  const layout = layoutTitle(title, THUMB_WIDTH - PADDING_X * 2);
  const svg = await satori(buildOverlayTree(layout) as Parameters<typeof satori>[0], {
    width: THUMB_WIDTH,
    height: THUMB_HEIGHT,
    fonts: [{ name: "Noto Sans JP", data: loadFont(), weight: 700, style: "normal" }],
  });
  const overlayPng = await sharp(Buffer.from(svg)).png().toBuffer();
  return sharp(background)
    .resize(THUMB_WIDTH, THUMB_HEIGHT, { fit: "cover", position: "centre" })
    .composite([{ input: overlayPng, top: 0, left: 0 }])
    .png()
    .toBuffer();
}
