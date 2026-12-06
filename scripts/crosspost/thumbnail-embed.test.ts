import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import {
  applyThumbnailEmbed,
  loadCrosspostImageConfig,
  resolveThumbnailUrl,
} from "./thumbnail-embed";
import { convertImagePaths } from "./convert-mdx";

const posts = [{ slug: "s1", thumbnail: { src: "/static/thumbnail-abc123.png" } }, { slug: "s2" }];
const base = { slug: "s1", title: "記事 [題]", posts, baseUrl: "https://cdn.example.com/" };

test("リポジトリの設定は qiita / zenn とも既定で画像なし(none)", () => {
  assert.deepEqual(loadCrosspostImageConfig(), { qiita: "none", zenn: "none" });
});

test("設定ファイルが無い/不正なら none にフォールバック", () => {
  assert.deepEqual(loadCrosspostImageConfig("/nonexistent.json"), { qiita: "none", zenn: "none" });
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "cfg-")), "c.json");
  fs.writeFileSync(f, JSON.stringify({ crosspost: { qiita: { image: "embed-top" }, zenn: { image: "weird" } } }));
  assert.deepEqual(loadCrosspostImageConfig(f), { qiita: "embed-top", zenn: "none" });
});

test("none: 本文にサムネ画像が含まれない", () => {
  assert.equal(applyThumbnailEmbed("本文", { ...base, mode: "none" }), "本文");
});

test("embed-top: Velite 出力から解決した絶対URLで冒頭に埋め込まれる", () => {
  const out = applyThumbnailEmbed("本文", { ...base, mode: "embed-top" });
  assert.equal(out, "![記事 題](https://cdn.example.com/static/thumbnail-abc123.png)\n\n本文");
  assert.ok(!out.includes("/blog/"));
});

test("embed-top でも解決不能なら警告して埋め込まない", () => {
  const warns: string[] = [];
  const out = applyThumbnailEmbed("本文", { ...base, slug: "s2", mode: "embed-top", warn: (m) => warns.push(m) });
  assert.equal(out, "本文");
  assert.equal(warns.length, 1);
  assert.equal(resolveThumbnailUrl("missing", { posts, baseUrl: "https://x" }), undefined);
});

test("convertImagePaths: 解決不能な画像は警告して alt のみ、/blog/{slug}/ のURLを出さない", () => {
  const warns: unknown[][] = [];
  const orig = console.warn;
  console.warn = (...a: unknown[]) => void warns.push(a);
  try {
    const body = "前\n![図1](./diagram.png)\n![解決済み](./ok.png)\n後";
    const out = convertImagePaths(body, "2026-01-01-x", { "./ok.png": "https://cdn/static/ok-111111.png" });
    assert.ok(!out.includes("/blog/"));
    assert.ok(!out.includes("./diagram.png"));
    assert.ok(out.includes("図1"));
    assert.ok(out.includes("![解決済み](https://cdn/static/ok-111111.png)"));
    assert.equal(warns.length, 1);
  } finally {
    console.warn = orig;
  }
});

test("convertImagePaths: インラインコード・コードブロック内の画像記法は書き換えない", () => {
  const body = [
    "説明: `![alt](./image.png)` が変換される",
    "```md",
    "![例](./example.png)",
    "```",
    "![本物](./real.png)",
  ].join("\n");
  const out = convertImagePaths(body, "s", { "./real.png": "https://cdn/static/real-222222.png" });
  // コード内はそのまま残る（警告対象にもならない）
  assert.ok(out.includes("`![alt](./image.png)`"));
  assert.ok(out.includes("```md\n![例](./example.png)\n```"));
  // コード外の画像だけ絶対URLに変換される
  assert.ok(out.includes("![本物](https://cdn/static/real-222222.png)"));
});
