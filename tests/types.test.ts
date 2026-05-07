import { describe, expect, it } from "vitest";
import type {
  ActionTaken,
  Category,
  Config,
  ConfigDefaults,
  DiscoveredVia,
  LocalRepo,
  Outcome,
  PrAttempt,
  PrCommentSeen,
  PrRun,
  RepoConfig,
} from "../src/types";

describe("types module", () => {
  it("exposes a runtime sentinel so the import has a value at runtime", async () => {
    const mod = await import("../src/types");
    expect(mod.CATEGORIES).toEqual([
      "lint",
      "unit_test",
      "integration_test",
      "build",
      "terraform",
      "docker",
      "other",
    ]);
  });

  it("type guards compile (compile-time check via assignment)", () => {
    const cat: Category = "lint";
    const act: ActionTaken = "rerun";
    const out: Outcome = null;
    const via: DiscoveredVia = "convention";
    const repo: RepoConfig = { service: "github.com", owner: "a", repo: "b" };
    const def: ConfigDefaults = {
      auto_fix_linting: true,
      auto_fix_bugs: false,
      auto_push: false,
      notify_on_new_comments: true,
    };
    const cfg: Config = {
      repos: [repo],
      defaults: def,
      poll_interval_min: 10,
      classifier_model: "haiku",
      search_roots: ["~"],
      search_excludes: [],
    };
    const _row1: PrRun = {
      id: 1,
      started_at: new Date(),
      finished_at: null,
      prs_checked: 0,
      actions_taken: 0,
      errors: null,
    };
    const _row2: PrAttempt = {
      id: 1,
      run_id: 1,
      repo: "a/b",
      pr_number: 1,
      head_sha: "abc",
      failing_checks: [],
      category: cat,
      classifier_reason: null,
      action: act,
      outcome: out,
      fix_commit_sha: null,
      fix_pushed: false,
      created_at: new Date(),
    };
    const _row3: PrCommentSeen = {
      id: 1,
      repo: "a/b",
      pr_number: 1,
      comment_id: "c1",
      comment_type: "issue",
      author: "alice",
      created_at_gh: new Date(),
      seen_at: new Date(),
      notified_at: null,
    };
    const _row4: LocalRepo = {
      id: 1,
      service: "github.com",
      owner: "a",
      repo: "b",
      local_path: null,
      discovered_via: via,
      last_verified: new Date(),
    };
    expect(cfg.repos).toHaveLength(1);
  });
});
