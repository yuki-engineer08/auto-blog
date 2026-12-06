/** `npm run thumbnail:samples` のエントリ。Gemini を呼ばずサンプル3枚を出力する */
import * as path from "path";
import { writeSamples } from "./samples";

writeSamples(path.join(process.cwd(), ".thumbnail-samples"))
  .then((files) => files.forEach((f) => console.log(`wrote ${f}`)))
  .catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
