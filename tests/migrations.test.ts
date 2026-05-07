import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const MIG_DIR = join(import.meta.dirname, "..", "migrations");

describe("migrations/001_init", () => {
  it("up.sql creates all four expected tables", async () => {
    const sql = await readFile(join(MIG_DIR, "001_init.up.sql"), "utf8");
    expect(sql).toMatch(/CREATE TABLE\s+pr_runs\b/);
    expect(sql).toMatch(/CREATE TABLE\s+pr_attempts\b/);
    expect(sql).toMatch(/CREATE TABLE\s+pr_comments_seen\b/);
    expect(sql).toMatch(/CREATE TABLE\s+local_repos\b/);
  });

  it("up.sql defines the dedup and recent indexes on pr_attempts", async () => {
    const sql = await readFile(join(MIG_DIR, "001_init.up.sql"), "utf8");
    expect(sql).toMatch(/pr_attempts_dedup_idx/);
    expect(sql).toMatch(/pr_attempts_recent_idx/);
  });

  it("up.sql preserves the FK behaviour from pr_attempts to pr_runs", async () => {
    const sql = await readFile(join(MIG_DIR, "001_init.up.sql"), "utf8");
    expect(sql).toMatch(
      /run_id\s+BIGINT\s+REFERENCES\s+pr_runs\s*\(\s*id\s*\)\s+ON\s+DELETE\s+SET\s+NULL/i,
    );
  });

  it("up.sql preserves the dedup UNIQUE constraints on pr_comments_seen and local_repos", async () => {
    const sql = await readFile(join(MIG_DIR, "001_init.up.sql"), "utf8");
    expect(sql).toMatch(
      /UNIQUE\s*\(\s*repo\s*,\s*pr_number\s*,\s*comment_id\s*,\s*comment_type\s*\)/i,
    );
    expect(sql).toMatch(/UNIQUE\s*\(\s*service\s*,\s*owner\s*,\s*repo\s*\)/i);
  });

  it("down.sql drops tables in reverse dependency order", async () => {
    const sql = await readFile(join(MIG_DIR, "001_init.down.sql"), "utf8");
    const order = ["local_repos", "pr_comments_seen", "pr_attempts", "pr_runs"];
    let lastIdx = -1;
    for (const tbl of order) {
      const idx = sql.indexOf(`DROP TABLE IF EXISTS ${tbl}`);
      expect(idx, `expected ${tbl} drop`).toBeGreaterThan(lastIdx);
      lastIdx = idx;
    }
  });
});
