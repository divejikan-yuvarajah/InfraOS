import fs from "node:fs";

import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { env } from "../config/env.js";
import { assertDemoSeedEnvironment, seedEnvFromProcess } from "../database/seeds/helpers/seed-guard.js";
import {
  migrateContractorUserLinks, rollbackContractorUserLinks, verifyContractorUserLinks, type LinkMapping,
} from "../modules/contractors/contractor-user-link.migration.js";

/**
 * Usage (dry-run by default):
 *   npm run db:migrate:contractor-links -w @infraos/api -- --mapping links.json            # report only
 *   npm run db:migrate:contractor-links -w @infraos/api -- --mapping links.json --commit   # write (disposable dev/test DB only)
 *   npm run db:migrate:contractor-links -w @infraos/api -- --rollback a@x,b@y [--commit]
 *   npm run db:migrate:contractor-links -w @infraos/api -- --verify
 * The mapping file is a JSON array of { userEmail, contractorRegistrationNumber, reason } that an owner has verified.
 * Commit and rollback writes are refused outside infraos_dev / infraos_test. This script is never run against deployed data.
 */
function arg(name: string): string | null {
  const i = process.argv.indexOf(name);
  return i >= 0 ? (process.argv[i + 1] ?? null) : null;
}

async function main(): Promise<void> {
  const commit = process.argv.includes("--commit");
  if (commit) assertDemoSeedEnvironment(seedEnvFromProcess(env));
  await connectDatabase(env);
  if (process.argv.includes("--verify")) {
    const report = await verifyContractorUserLinks();
    console.log(JSON.stringify(report, null, 2));
    process.exitCode = report.ok ? 0 : 1;
  } else if (arg("--rollback")) {
    console.log(JSON.stringify(await rollbackContractorUserLinks(arg("--rollback")!.split(","), commit), null, 2));
  } else {
    const file = arg("--mapping");
    if (!file) throw new Error("--mapping <file.json> is required");
    const mappings = JSON.parse(fs.readFileSync(file, "utf8")) as LinkMapping[];
    const report = await migrateContractorUserLinks(mappings, commit);
    console.log(`INFRAOS contractor link migration (${report.mode}): PASS`);
    console.log(JSON.stringify(report, null, 2));
  }
  await disconnectDatabase();
}

main().catch(async (error: unknown) => {
  console.error("INFRAOS contractor link migration: FAIL");
  console.error(error instanceof Error ? error.message : "migration failed");
  try { await disconnectDatabase(); } catch { /* ignore */ }
  process.exitCode = 1;
});
