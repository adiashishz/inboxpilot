import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { processInbox } from "./lib/pipeline.ts";
const output = processInbox(
  JSON.parse(readFileSync("data/client-inbox.json", "utf8")),
);
mkdirSync("output", { recursive: true });
writeFileSync(
  "output/processed-inbox.json",
  JSON.stringify(output, null, 2) + "\n",
);
console.table(
  output.rows.map(({ id, action, category, team }) => ({
    id,
    action,
    category,
    team,
  })),
);
