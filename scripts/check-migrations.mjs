import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const errors = [];

// This historical Muchera Connect SQL is not registered in Drizzle's journal.
// Its exact deployment provenance is not established by the Drizzle history,
// while the corresponding production tables already exist. Keep it explicitly
// excluded until reconciled; do not register or replay it through drizzle-kit.
const LEGACY_MANUAL_DRIZZLE_FILES = new Set([
  "0006_muchera_connect_workrooms.sql",
]);

async function checkSupabaseMigrations() {
  const directory = "supabase/migrations";
  let files;

  try {
    files = (await readdir(directory)).filter((file) => file.endsWith(".sql"));
  } catch {
    console.log("Skipping Supabase migration check: directory not found.");
    return;
  }

  const versions = new Map();

  for (const file of files) {
    const match = file.match(/^(\d+)_.*\.sql$/);
    if (!match) {
      errors.push(`Invalid Supabase migration filename: ${directory}/${file}`);
      continue;
    }

    const names = versions.get(match[1]) ?? [];
    names.push(file);
    versions.set(match[1], names);
  }

  for (const [version, names] of versions) {
    if (names.length > 1) {
      errors.push(
        `Duplicate Supabase migration version ${version}: ${names.join(", ")}`,
      );
    }
  }

  console.log(`Checked ${files.length} Supabase SQL migration files.`);
}

async function checkDrizzleJournal() {
  const directory = "drizzle/migrations";
  const journalPath = join(directory, "meta", "_journal.json");

  let files;
  let journal;

  try {
    files = (await readdir(directory)).filter((file) => file.endsWith(".sql"));
    journal = JSON.parse(await readFile(journalPath, "utf8"));
  } catch (error) {
    errors.push(`Unable to read Drizzle migrations or journal: ${error.message}`);
    return;
  }

  const journalTags = new Set(
    (journal.entries ?? []).map((entry) => `${entry.tag}.sql`),
  );
  const migrationFiles = new Set(files);

  for (const file of files) {
    if (!journalTags.has(file) && !LEGACY_MANUAL_DRIZZLE_FILES.has(file)) {
      errors.push(`Drizzle migration is missing from _journal.json: ${file}`);
    }
  }

  for (const file of LEGACY_MANUAL_DRIZZLE_FILES) {
    if (!migrationFiles.has(file)) {
      errors.push(`Expected legacy manual Drizzle SQL file is missing: ${file}`);
    }
  }

  for (const file of journalTags) {
    if (!migrationFiles.has(file)) {
      errors.push(`Drizzle journal entry has no matching SQL file: ${file}`);
    }
  }

  console.log(
    `Checked ${files.length} Drizzle SQL migration files against ${journalTags.size} journal entries.`,
  );
}

await checkSupabaseMigrations();
await checkDrizzleJournal();

if (errors.length > 0) {
  console.error("\nMigration integrity checks failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log("Migration integrity checks passed.");
}
