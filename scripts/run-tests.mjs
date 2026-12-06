/**
 * 単体テストランナー: scripts 配下の *.test.ts を列挙し、tsx 経由で Node 組み込みの test runner に渡す。
 * Node 20 は --test の glob 展開に未対応で、Windows の npm script はシェル展開も効かないため、
 * ファイル列挙をここで行う。GEMINI_API_KEY は意図的に空にし、実 API に届かないことを保証する。
 */
import { readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = dirname(fileURLToPath(import.meta.url));
const files = readdirSync(root, { recursive: true })
  .map((f) => String(f))
  .filter((f) => f.endsWith(".test.ts"))
  .map((f) => join(root, f))
  .sort();

if (files.length === 0) {
  console.error("No test files found");
  process.exit(1);
}

const env = { ...process.env };
delete env.GEMINI_API_KEY;
const result = spawnSync(process.execPath, ["--import", "tsx", "--test", ...files], {
  stdio: "inherit",
  env,
});
process.exit(result.status ?? 1);
