import type { Link, Paragraph, Root, Text } from "mdast";
import type { MdxJsxFlowElement } from "mdast-util-mdx-jsx";

/**
 * 本文で「URLだけを1行で置いた段落」を、<LinkCard /> に差し替える。
 * タイトル・説明・画像は、ビルド時にリンク先のOGPから取る。
 * 取れなかったとき（接続できない・タイトルがない）は、普通のリンクのまま残す。
 *
 * `[文字](URL)` の形や、文の中に書いたURLはカードにしない。
 */

type Ogp = { title: string; description: string; image: string };

const FETCH_TIMEOUT_MS = 8000;
const cache = new Map<string, Promise<Ogp | null>>();

/** 段落の中身がURL1つだけなら、そのURLを返す */
function standaloneUrl(node: Paragraph): string | null {
  if (node.children.length !== 1) return null;
  const child = node.children[0];
  let url: string | null = null;
  if (child.type === "text") url = (child as Text).value.trim();
  if (child.type === "link") {
    const link = child as Link;
    const label = link.children.length === 1 && link.children[0].type === "text"
      ? link.children[0].value
      : null;
    if (label === link.url) url = link.url;
  }
  return url && /^https?:\/\/\S+$/.test(url) ? url : null;
}

function decodeEntities(value: string): string {
  const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] !== "#") return named[code.toLowerCase()] ?? match;
    const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : Number(code.slice(1));
    return n <= 0x10ffff ? String.fromCodePoint(n) : match;
  });
}

function readMeta(html: string, key: string): string {
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    const name = /\b(?:property|name)\s*=\s*(["'])(.*?)\1/i.exec(tag)?.[2];
    if (name?.toLowerCase() !== key) continue;
    const content = /\bcontent\s*=\s*(["'])([\s\S]*?)\1/i.exec(tag)?.[2];
    if (content) return decodeEntities(content).trim();
  }
  return "";
}

async function fetchOgp(url: string): Promise<Ogp | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    if (!res.ok) return null;
    const html = await res.text();
    const title =
      readMeta(html, "og:title") ||
      decodeEntities(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? "").trim();
    if (!title) return null;
    const image = readMeta(html, "og:image");
    return {
      title,
      description: readMeta(html, "og:description") || readMeta(html, "description"),
      image: image ? new URL(image, res.url || url).href : "",
    };
  } catch {
    return null;
  }
}

export function remarkLinkCard() {
  return async (tree: Root) => {
    const targets: { index: number; url: string }[] = [];
    // 本文の一番外側の段落だけを対象にする（箇条書きや引用の中はそのまま）
    tree.children.forEach((node, index) => {
      if (node.type !== "paragraph") return;
      const url = standaloneUrl(node);
      if (url) targets.push({ index, url });
    });

    await Promise.all(
      targets.map(async ({ index, url }) => {
        if (!cache.has(url)) cache.set(url, fetchOgp(url));
        const ogp = await cache.get(url);
        if (!ogp) {
          console.warn(`[link-card] OGPを取得できないため、普通のリンクのままにします: ${url}`);
          return;
        }
        const card: MdxJsxFlowElement = {
          type: "mdxJsxFlowElement",
          name: "LinkCard",
          attributes: Object.entries({ url, ...ogp }).map(([name, value]) => ({
            type: "mdxJsxAttribute",
            name,
            value,
          })),
          children: [],
        };
        tree.children[index] = card;
      }),
    );
  };
}
