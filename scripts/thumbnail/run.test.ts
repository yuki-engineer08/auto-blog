import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { loadConfig, type ThumbnailConfig } from "./config";
import { decideAction, formatSummary, runThumbnail, UserInputError, type RunOptions } from "./run";
import { parseArgs } from "./args";

/** 一時ディレクトリに記事を作るヘルパー */
function setup(articles: Record<string, { frontmatterExtra?: string; png?: boolean }>) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "thumb-test-"));
  for (const [slug, a] of Object.entries(articles)) {
    fs.mkdirSync(path.join(dir, slug));
    fs.writeFileSync(
      path.join(dir, slug, "index.mdx"),
      `---\ntitle: T-${slug}\ndescription: D-${slug}\ndate: '2026-01-01'\ntags:\n  - aws\n${a.frontmatterExtra ?? ""}published: true\n---\n\n本文\n`
    );
    if (a.png) fs.writeFileSync(path.join(dir, slug, "thumbnail.png"), "OLD");
  }
  return dir;
}

function snapshot(dir: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const slug of fs.readdirSync(dir)) {
    for (const f of fs.readdirSync(path.join(dir, slug))) {
      out[`${slug}/${f}`] = fs.readFileSync(path.join(dir, slug, f), "utf-8");
    }
  }
  return out;
}

function baseOpts(dir: string, overrides: Partial<RunOptions> = {}) {
  const calls: string[] = [];
  const warnings: string[] = [];
  const opts: RunOptions = {
    slugs: [],
    force: false,
    contentDir: dir,
    config: loadConfig(),
    generate: async (prompt) => {
      calls.push(prompt);
      return Buffer.from("BG");
    },
    compose: async (bg, title) => Buffer.from(`PNG:${bg.toString()}:${title}`),
    modelId: "test-model",
    sleep: async () => {},
    log: { info: () => {}, warn: (m) => warnings.push(m) },
    ...overrides,
  };
  return { opts, calls, warnings };
}

test("decideAction: キャッシュ・writeback・force の判定", () => {
  assert.equal(decideAction({ hasThumbnailField: true, pngExists: true, force: false }).action, "skip");
  assert.equal(decideAction({ hasThumbnailField: false, pngExists: true, force: false }).action, "writeback-only");
  assert.equal(decideAction({ hasThumbnailField: false, pngExists: false, force: false }).action, "generate");
  assert.equal(decideAction({ hasThumbnailField: true, pngExists: true, force: true }).action, "generate");
});

test("未設定記事: png 保存と thumbnail 書き込みが行われ、他は不変。再実行はスキップ、--force で再生成", async () => {
  const dir = setup({ a: {} });
  const before = fs.readFileSync(path.join(dir, "a/index.mdx"), "utf-8");
  const { opts, calls } = baseOpts(dir, { slugs: ["a"] });
  const r1 = await runThumbnail(opts);
  assert.equal(r1[0].status, "generated");
  assert.equal(calls.length, 1);
  assert.ok(fs.readFileSync(path.join(dir, "a/thumbnail.png"), "utf-8").startsWith("PNG:BG:T-a"));
  const after = fs.readFileSync(path.join(dir, "a/index.mdx"), "utf-8");
  assert.equal(after.replace("thumbnail: ./thumbnail.png\n", ""), before);

  const r2 = await runThumbnail(opts);
  assert.equal(r2[0].status, "skipped");
  assert.equal(calls.length, 1); // Gemini は呼ばれない

  const r3 = await runThumbnail({ ...opts, force: true });
  assert.equal(r3[0].status, "generated");
  assert.equal(calls.length, 2);
});

test("プロンプトに文字を入れない指示が渡る", async () => {
  const dir = setup({ a: {} });
  const { opts, calls } = baseOpts(dir, { slugs: ["a"] });
  await runThumbnail(opts);
  assert.ok(calls[0].includes("文字・ロゴ"));
});

test("設定済み記事は Gemini を呼ばず全件スキップ・ファイル不変", async () => {
  const dir = setup({ a: { frontmatterExtra: "thumbnail: ./x.jpg\n" }, b: { frontmatterExtra: "thumbnail: ./y.png\n" } });
  const snap = snapshot(dir);
  const { opts, calls } = baseOpts(dir, { slugs: ["a", "b"] });
  const results = await runThumbnail(opts);
  assert.deepEqual(results.map((r) => r.status), ["skipped", "skipped"]);
  assert.equal(calls.length, 0);
  assert.deepEqual(snapshot(dir), snap);
});

test("thumbnail.png があり frontmatter 未設定なら、再生成せず書き込みのみ", async () => {
  const dir = setup({ a: { png: true } });
  const { opts, calls } = baseOpts(dir, { slugs: ["a"] });
  const r = await runThumbnail(opts);
  assert.equal(r[0].status, "written-back");
  assert.equal(calls.length, 0);
  assert.equal(fs.readFileSync(path.join(dir, "a/thumbnail.png"), "utf-8"), "OLD");
  assert.ok(fs.readFileSync(path.join(dir, "a/index.mdx"), "utf-8").includes("thumbnail: ./thumbnail.png"));
});

test("生成上限: 上限枚数だけ生成し、残りは警告とサマリに列挙される", async () => {
  const dir = setup({ a: {}, b: {}, c: {}, d: {} });
  const config: ThumbnailConfig = { ...loadConfig(), maxGenerationsPerRun: 2 };
  const { opts, calls, warnings } = baseOpts(dir, { slugs: ["a", "b", "c", "d"], config });
  const r = await runThumbnail(opts);
  assert.deepEqual(r.map((x) => x.status), ["generated", "generated", "over-limit", "over-limit"]);
  assert.equal(calls.length, 2);
  assert.equal(warnings.length, 2);
  assert.ok(formatSummary(r).includes("c"));
  assert.ok(!fs.existsSync(path.join(dir, "c/thumbnail.png")));
});

test("Gemini が常に失敗: リトライ(計4回呼び出し)後、サムネなしで続行・警告・ファイル不変", async () => {
  const dir = setup({ a: {} });
  const snap = snapshot(dir);
  const sleeps: number[] = [];
  let n = 0;
  const { opts, warnings } = baseOpts(dir, {
    slugs: ["a"],
    apiKey: "SECRET-KEY-VALUE",
    generate: async () => {
      n++;
      throw new Error("API error for key SECRET-KEY-VALUE");
    },
    sleep: async (ms) => {
      sleeps.push(ms);
    },
  });
  const r = await runThumbnail(opts);
  assert.equal(r[0].status, "failed");
  assert.equal(n, 4); // 初回 + リトライ3回
  assert.equal(sleeps.length, 3);
  assert.ok(sleeps[0] < sleeps[1] && sleeps[1] < sleeps[2], "間隔は延びる");
  assert.ok(sleeps[0] >= 1000, "短間隔の連続リトライはしない");
  assert.ok(warnings.length >= 1);
  assert.ok(warnings.every((w) => !w.includes("SECRET-KEY-VALUE")), "キーが伏せ字になっている");
  assert.deepEqual(snapshot(dir), snap);
});

test("リトライ中に成功すれば生成される", async () => {
  const dir = setup({ a: {} });
  let n = 0;
  const { opts } = baseOpts(dir, {
    slugs: ["a"],
    generate: async () => {
      if (++n < 3) throw new Error("transient");
      return Buffer.from("BG");
    },
  });
  const r = await runThumbnail(opts);
  assert.equal(r[0].status, "generated");
  assert.equal(n, 3);
});

test("API キー未設定: Gemini を呼ばず、サムネなしで続行・ファイル不変", async () => {
  const dir = setup({ a: {} });
  const snap = snapshot(dir);
  const { opts, warnings } = baseOpts(dir, { slugs: ["a"], generate: null });
  const r = await runThumbnail(opts);
  assert.equal(r[0].status, "failed");
  assert.equal(warnings.length, 1);
  assert.deepEqual(snapshot(dir), snap);
});

test("存在しない slug は UserInputError", async () => {
  const dir = setup({ a: {} });
  const { opts } = baseOpts(dir, { slugs: ["nope"] });
  await assert.rejects(runThumbnail(opts), UserInputError);
  await assert.rejects(runThumbnail({ ...opts, slugs: [] }), UserInputError);
  await assert.rejects(runThumbnail({ ...opts, slugs: ["../x"] }), UserInputError);
});

test("parseArgs", () => {
  assert.deepEqual(parseArgs(["a", "b", "--force", "--style", "clean-diagram"]), {
    slugs: ["a", "b"],
    force: true,
    preset: "clean-diagram",
  });
  assert.throws(() => parseArgs(["--bogus"]), UserInputError);
});
