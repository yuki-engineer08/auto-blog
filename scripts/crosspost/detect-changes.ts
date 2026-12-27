import { execFileSync, execSync } from "child_process";
import * as fs from "fs";
import * as path from "path";
import matter from "gray-matter";
import { isScheduled, todayInJapan } from "../../lib/schedule";

/**
 * 予約投稿のうち、今日（日本時間）公開になった記事を返す。
 * 「今日より前にコミットされ、date が今日」の記事だけを選ぶ（当日にpushした記事は、pushの時点で転載済み）。
 * Qiita IDの書き戻し（[skip ci]）は、記事の更新として数えない。
 */
export function detectDueToday(
  repoRoot: string = path.resolve(__dirname, "../.."),
  now: Date = new Date()
): string[] {
  const today = todayInJapan(now);
  const blogDir = path.join(repoRoot, "content/blog");

  return fs
    .readdirSync(blogDir)
    .map((slug) => `content/blog/${slug}/index.mdx`)
    .filter((file) => {
      const fullPath = path.join(repoRoot, file);
      if (!fs.existsSync(fullPath)) return false;

      const { data } = matter(fs.readFileSync(fullPath, "utf-8"));
      const date = data.date instanceof Date ? data.date.toISOString() : String(data.date);
      if (data.published !== true || date.slice(0, 10) !== today) return false;

      const committedAt = execFileSync(
        "git",
        ["log", "-1", "--format=%cI", "--fixed-strings", "--invert-grep", "--grep=[skip ci]", "--", file],
        { cwd: repoRoot, encoding: "utf-8" }
      ).trim();
      return committedAt !== "" && todayInJapan(new Date(committedAt)) < today;
    });
}

/**
 * Returns the list of changed MDX article paths that are published.
 * Paths are relative to the repository root (e.g., "content/blog/2025-01-01-slug/index.mdx").
 */
export function detectChanges(before?: string, after?: string): string[] {
  // 毎朝の自動デプロイの後に動くときは、差分ではなく「今日公開になった予約記事」を対象にする
  if (process.env.CROSSPOST_MODE === "scheduled") return detectDueToday();

  let diffRange: string;

  if (before && after) {
    diffRange = `${before} ${after}`;
  } else {
    const envBefore = process.env.GITHUB_BEFORE;
    const envAfter = process.env.GITHUB_SHA;
    if (envBefore && envAfter) {
      diffRange = `${envBefore} ${envAfter}`;
    } else {
      // Local fallback: compare HEAD~1 to HEAD
      diffRange = "HEAD~1 HEAD";
    }
  }

  let output: string;
  try {
    output = execSync(`git diff --name-only ${diffRange}`, {
      encoding: "utf-8",
    }).trim();
  } catch (err) {
    console.error(`Failed to run git diff: ${(err as Error).message}`);
    process.exit(1);
  }

  if (!output) {
    return [];
  }

  const changedFiles = output.split("\n").map((f) => f.trim()).filter(Boolean);

  // Filter for content/blog/*/index.mdx pattern
  const mdxPattern = /^content\/blog\/[^/]+\/index\.mdx$/;
  const mdxFiles = changedFiles.filter((f) => mdxPattern.test(f));

  // Filter for published: true
  const repoRoot = path.resolve(__dirname, "../..");
  const publishedFiles = mdxFiles.filter((f) => {
    const fullPath = path.join(repoRoot, f);
    if (!fs.existsSync(fullPath)) {
      // File was deleted or not present — skip
      return false;
    }
    try {
      const raw = fs.readFileSync(fullPath, "utf-8");
      const { data } = matter(raw);
      // 予約中（日付が先）の記事は、ブログに出る前に転載しない
      return data.published === true && !isScheduled(data.date);
    } catch {
      return false;
    }
  });

  return publishedFiles;
}

// When run directly as a script
if (require.main === module) {
  const before = process.argv[2];
  const after = process.argv[3];
  const files = detectChanges(before, after);
  files.forEach((f) => console.log(f));
}
