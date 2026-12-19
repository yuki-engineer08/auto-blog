import type { Blockquote, Root, Strong, Text } from "mdast";

/**
 * 本文で、最初の段落が太字の「用語メモ」だけの引用ブロック（`> **用語メモ**` で始まるもの）に、
 * `term-note` クラスを付ける。見た目（薄いグレーの背景と枠線）は app/globals.css 側で決める。
 *
 * 専用のJSXコンポーネントにしないのは、QiitaとZennへの変換が、PascalCaseのJSXを本文ごと消すため。
 * 引用ブロックのままなら、変換後も用語メモが残る。
 */

type Parent = { children: unknown[] };

function isTermNote(node: Blockquote): boolean {
  const first = node.children[0];
  if (!first || first.type !== "paragraph" || first.children.length !== 1) return false;
  const strong = first.children[0];
  if (strong.type !== "strong") return false;
  const text = (strong as Strong).children[0];
  return (
    (strong as Strong).children.length === 1 &&
    text.type === "text" &&
    (text as Text).value.trim() === "用語メモ"
  );
}

function walk(node: Parent) {
  for (const child of node.children) {
    const c = child as { type: string; data?: Record<string, unknown> } & Partial<Parent>;
    if (c.type === "blockquote" && isTermNote(c as unknown as Blockquote)) {
      c.data = { ...c.data, hProperties: { className: ["term-note"] } };
    }
    if (c.children) walk(c as Parent);
  }
}

export function remarkTermNote() {
  return (tree: Root) => walk(tree);
}
