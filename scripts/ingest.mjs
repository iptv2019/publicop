import { appendFile, readFile, writeFile } from "node:fs/promises";
import { collectFeeds, mergeFeedItems, SOURCE_NAMES } from "./feeds.mjs";

const feedPath = new URL("../src/data/feed.json", import.meta.url);

async function main() {
  const args = process.argv.slice(2);
  const cutoffDate = args.find(arg => arg.startsWith("--through="))?.slice(10);
  const now = Date.now();
  const through = cutoffDate ? Date.parse(`${cutoffDate}T23:59:59.999-03:00`) : now;
  if (!Number.isFinite(through) || through > now) throw new Error("Data de corte inválida.");

  const previous = JSON.parse(await readFile(feedPath, "utf8"));
  const base = (Array.isArray(previous) ? previous : previous.items ?? [])
    .filter(article => Number.isFinite(article.timestamp) && article.timestamp > 0 && article.timestamp <= through);
  const result = await collectFeeds({ through, now });
  if (!result.sources) throw new Error("Nenhum feed respondeu; snapshot mantido.");

  const items = mergeFeedItems(base, result.items);
  const added = items.filter(article => !base.includes(article)).length;
  const payload = {
    updatedAt: cutoffDate ? previous.updatedAt : new Date(result.at).toISOString(),
    ...(cutoffDate ? { coverageThrough: new Date(through).toISOString() } : {}),
    schedule: "0 15 * * * (12:00 America/Sao_Paulo)",
    sources: result.sources,
    outlets: SOURCE_NAMES,
    errors: result.errors,
    itemCount: items.length,
    addedThisRun: added,
    items,
  };

  console.log(`[ingest] ${items.length} matérias (${added} novas), ${result.sources} feeds consultados.`);
  if (args.includes("--dry-run")) return;
  await writeFile(feedPath, JSON.stringify(payload, null, 2) + "\n");
  if (process.env.GITHUB_OUTPUT) {
    await appendFile(process.env.GITHUB_OUTPUT, `added=${added}\nitemCount=${items.length}\n`);
  }
}

main().catch(error => { console.error("[ingest]", error.message); process.exitCode = 1; });
