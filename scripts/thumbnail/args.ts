/** サムネイル生成 CLI の引数解析 */
import { UserInputError } from "./run";

/** コマンドライン引数を解釈する */
export function parseArgs(argv: string[]): { slugs: string[]; force: boolean; preset?: string } {
  const slugs: string[] = [];
  let force = false;
  let preset: string | undefined;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--force" || a === "-f") force = true;
    else if (a === "--style") {
      preset = argv[++i];
      if (!preset) throw new UserInputError("--style にはプリセット名が必要です");
    } else if (a.startsWith("--style=")) preset = a.slice("--style=".length);
    else if (a.startsWith("-")) throw new UserInputError(`不明なオプションです: ${a}`);
    else slugs.push(a);
  }
  return { slugs, force, preset };
}

