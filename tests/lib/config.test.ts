import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ConfigError, loadConfig, resolveRepoFlags } from "../../src/lib/config";

const FIXTURES = join(import.meta.dirname, "..", "fixtures");

describe("loadConfig", () => {
  it("loads a fully populated config", async () => {
    const cfg = await loadConfig(join(FIXTURES, "config-full.json"));
    expect(cfg.repos).toHaveLength(2);
    expect(cfg.repos[0]!.owner).toBe("foo");
    expect(cfg.defaults.auto_fix_linting).toBe(true);
    expect(cfg.poll_interval_min).toBe(10);
    expect(cfg.search_roots).toEqual(["~", "/opt/code"]);
  });

  it("applies default values for missing defaults fields", async () => {
    const cfg = await loadConfig(join(FIXTURES, "config-minimal.json"));
    expect(cfg.defaults.auto_fix_linting).toBe(true);
    expect(cfg.defaults.auto_fix_bugs).toBe(false);
    expect(cfg.defaults.auto_push).toBe(false);
    expect(cfg.defaults.notify_on_new_comments).toBe(true);
  });

  it("throws ConfigError when file is missing", async () => {
    await expect(loadConfig("/nonexistent/path/config.json")).rejects.toBeInstanceOf(ConfigError);
  });

  it("throws ConfigError when file is invalid JSON", async () => {
    const dir = await mkdtemp(join(tmpdir(), "pr-minder-cfg-"));
    const path = join(dir, "broken.json");
    await writeFile(path, "{ this is not json");
    try {
      await expect(loadConfig(path)).rejects.toBeInstanceOf(ConfigError);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("throws ConfigError when required top-level field is missing", async () => {
    const dir = await mkdtemp(join(tmpdir(), "pr-minder-cfg-"));
    const path = join(dir, "missing-fields.json");
    await writeFile(path, JSON.stringify({ repos: [] }));
    try {
      await expect(loadConfig(path)).rejects.toBeInstanceOf(ConfigError);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  const validBase = {
    repos: [],
    defaults: {},
    poll_interval_min: 10,
    classifier_model: "haiku",
    search_roots: ["~"],
    search_excludes: [],
  };

  async function expectShapeRejection(override: Record<string, unknown>) {
    const dir = await mkdtemp(join(tmpdir(), "pr-minder-cfg-"));
    const path = join(dir, "bad-shape.json");
    await writeFile(path, JSON.stringify({ ...validBase, ...override }));
    try {
      await expect(loadConfig(path)).rejects.toBeInstanceOf(ConfigError);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }

  it("rejects non-array repos", async () => {
    await expectShapeRejection({ repos: "not-an-array" });
  });

  it("rejects non-object defaults", async () => {
    await expectShapeRejection({ defaults: "garbage" });
  });

  it("rejects non-number poll_interval_min", async () => {
    await expectShapeRejection({ poll_interval_min: "10" });
  });

  it("rejects non-string classifier_model", async () => {
    await expectShapeRejection({ classifier_model: 42 });
  });

  it("rejects search_roots with non-string elements", async () => {
    await expectShapeRejection({ search_roots: ["~", 5] });
  });

  it("rejects a repo entry missing required fields", async () => {
    await expectShapeRejection({
      repos: [{ service: "github.com", owner: "foo" }],
    });
  });

  it("rejects a repo entry with wrong-type override flag", async () => {
    await expectShapeRejection({
      repos: [
        {
          service: "github.com",
          owner: "foo",
          repo: "bar",
          auto_fix_linting: "yes",
        },
      ],
    });
  });

  it("rejects defaults block with wrong-type field", async () => {
    await expectShapeRejection({ defaults: { auto_fix_linting: "yes" } });
  });
});

describe("resolveRepoFlags", () => {
  it("uses repo overrides when present", async () => {
    const cfg = await loadConfig(join(FIXTURES, "config-full.json"));
    const repo = cfg.repos[0]!;
    const flags = resolveRepoFlags(repo, cfg.defaults);
    expect(flags.auto_fix_linting).toBe(true);
    expect(flags.auto_fix_bugs).toBe(true);
    expect(flags.auto_push).toBe(true);
  });

  it("falls back to defaults when repo lacks overrides", async () => {
    const cfg = await loadConfig(join(FIXTURES, "config-full.json"));
    const repo = cfg.repos[1]!;
    const flags = resolveRepoFlags(repo, cfg.defaults);
    expect(flags.auto_fix_linting).toBe(cfg.defaults.auto_fix_linting);
    expect(flags.auto_fix_bugs).toBe(cfg.defaults.auto_fix_bugs);
    expect(flags.auto_push).toBe(cfg.defaults.auto_push);
  });
});
