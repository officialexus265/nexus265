import { PrismaClient } from "@prisma/client";
import { spawnSync } from "node:child_process";

const BASELINE_MIGRATION = "20261201000000_baseline";
const prisma = new PrismaClient();

function run(command, args) {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    env: process.env,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} failed with exit code ${result.status}`);
  }
}

try {
  // Existing production databases predate Prisma Migrate. Mark the snapshot
  // migration as applied instead of trying to recreate tables that already exist.
  const userTable = await prisma.$queryRaw`
    SELECT to_regclass('public."User"') IS NOT NULL AS exists
  `;

  if (userTable[0]?.exists) {
    const migrationTable = await prisma.$queryRaw`
      SELECT to_regclass('public."_prisma_migrations"') IS NOT NULL AS exists
    `;

    let baselineApplied = false;
    if (migrationTable[0]?.exists) {
      const rows = await prisma.$queryRaw`
        SELECT EXISTS (
          SELECT 1 FROM public."_prisma_migrations"
          WHERE migration_name = ${BASELINE_MIGRATION}
            AND finished_at IS NOT NULL
            AND rolled_back_at IS NULL
        ) AS applied
      `;
      baselineApplied = Boolean(rows[0]?.applied);
    }

    if (!baselineApplied) {
      console.log(`Existing database detected; baselining ${BASELINE_MIGRATION}.`);
      await prisma.$disconnect();
      run("npx", ["prisma", "migrate", "resolve", "--applied", BASELINE_MIGRATION]);
    }
  } else {
    console.log("No existing User table detected; Prisma will create the database from the baseline migration.");
  }

  await prisma.$disconnect();
  run("npx", ["prisma", "migrate", "deploy"]);
  run("npm", ["run", "db:seed"]);
} catch (error) {
  await prisma.$disconnect().catch(() => undefined);
  console.error("Production database migration failed; stopping the deployment.", error);
  process.exitCode = 1;
}
