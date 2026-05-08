export const CATEGORIES = [
  "lint",
  "unit_test",
  "integration_test",
  "build",
  "terraform",
  "docker",
  "other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const ACTIONS = [
  "rerun",
  "fix-attempted",
  "notified",
  "skipped_dirty",
  "skipped_dedup",
  "skipped_no_local_path",
  "skipped_disabled",
] as const;
export type ActionTaken = (typeof ACTIONS)[number];

export type Outcome = "success" | "failed" | "complex_bailout" | null;

export const DISCOVERED_VIA = ["convention", "search", "manual_config", "not_found"] as const;
export type DiscoveredVia = (typeof DISCOVERED_VIA)[number];

export interface RepoConfig {
  service: string;
  owner: string;
  repo: string;
  path?: string;
  auto_fix_linting?: boolean;
  auto_fix_bugs?: boolean;
  auto_push?: boolean;
}

export interface ConfigDefaults {
  auto_fix_linting: boolean;
  auto_fix_bugs: boolean;
  auto_push: boolean;
  notify_on_new_comments: boolean;
}

export interface Config {
  repos: RepoConfig[];
  defaults: ConfigDefaults;
  poll_interval_min: number;
  classifier_model: string;
  search_roots: string[];
  search_excludes: string[];
}

export interface PrRun {
  id: number;
  started_at: Date;
  finished_at: Date | null;
  prs_checked: number;
  actions_taken: number;
  errors: unknown;
}

export interface PrAttempt {
  id: number;
  run_id: number | null;
  repo: string;
  pr_number: number;
  head_sha: string;
  failing_checks: unknown;
  category: Category;
  classifier_reason: string | null;
  action: ActionTaken;
  outcome: Outcome;
  fix_commit_sha: string | null;
  fix_pushed: boolean;
  created_at: Date;
}

export interface PrCommentSeen {
  id: number;
  repo: string;
  pr_number: number;
  comment_id: string;
  comment_type: string;
  author: string;
  created_at_gh: Date;
  seen_at: Date;
  notified_at: Date | null;
}

export interface LocalRepo {
  id: number;
  service: string;
  owner: string;
  repo: string;
  local_path: string | null;
  discovered_via: DiscoveredVia;
  last_verified: Date;
}
