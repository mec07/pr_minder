import { readFile } from "node:fs/promises";
import type { Config, ConfigDefaults, RepoConfig } from "../types";

export class ConfigError extends Error {
  constructor(
    message: string,
    public override readonly cause?: unknown,
  ) {
    super(message);
    this.name = "ConfigError";
  }
}

const DEFAULT_DEFAULTS: ConfigDefaults = {
  auto_fix_linting: true,
  auto_fix_bugs: false,
  auto_push: false,
  notify_on_new_comments: true,
};

const REQUIRED_FIELDS = [
  "repos",
  "defaults",
  "poll_interval_min",
  "classifier_model",
  "search_roots",
  "search_excludes",
] as const;

const REPO_BOOLEAN_OVERRIDES = ["auto_fix_linting", "auto_fix_bugs", "auto_push"] as const;

const DEFAULTS_FIELDS = [
  "auto_fix_linting",
  "auto_fix_bugs",
  "auto_push",
  "notify_on_new_comments",
] as const;

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function validateRepo(value: unknown, idx: number): RepoConfig {
  if (!isPlainObject(value)) {
    throw new ConfigError(`Config field 'repos[${idx}]' must be an object`);
  }
  for (const key of ["service", "owner", "repo"] as const) {
    const v = value[key];
    if (typeof v !== "string" || v.length === 0) {
      throw new ConfigError(`Config field 'repos[${idx}].${key}' must be a non-empty string`);
    }
  }
  if ("path" in value && typeof value.path !== "string") {
    throw new ConfigError(`Config field 'repos[${idx}].path' must be a string`);
  }
  for (const key of REPO_BOOLEAN_OVERRIDES) {
    if (key in value && typeof value[key] !== "boolean") {
      throw new ConfigError(`Config field 'repos[${idx}].${key}' must be a boolean`);
    }
  }
  return value as unknown as RepoConfig;
}

function validateDefaultsBlock(value: unknown): Partial<ConfigDefaults> {
  if (!isPlainObject(value)) {
    throw new ConfigError("Config field 'defaults' must be an object");
  }
  for (const key of DEFAULTS_FIELDS) {
    if (key in value && typeof value[key] !== "boolean") {
      throw new ConfigError(`Config field 'defaults.${key}' must be a boolean`);
    }
  }
  return value as Partial<ConfigDefaults>;
}

function validateStringArray(value: unknown, field: string): string[] {
  if (!Array.isArray(value) || !value.every((v) => typeof v === "string")) {
    throw new ConfigError(`Config field '${field}' must be an array of strings`);
  }
  return value;
}

export async function loadConfig(path: string): Promise<Config> {
  let raw: string;
  try {
    raw = await readFile(path, "utf8");
  } catch (err) {
    throw new ConfigError(`Could not read config at ${path}`, err);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new ConfigError(`Config at ${path} is not valid JSON`, err);
  }

  if (!isPlainObject(parsed)) {
    throw new ConfigError(`Config at ${path} must be a JSON object`);
  }

  for (const key of REQUIRED_FIELDS) {
    if (!(key in parsed)) {
      throw new ConfigError(`Config is missing required field: ${key}`);
    }
  }

  if (!Array.isArray(parsed.repos)) {
    throw new ConfigError("Config field 'repos' must be an array");
  }
  const repos = parsed.repos.map((r, i) => validateRepo(r, i));

  const defaultsRaw = validateDefaultsBlock(parsed.defaults);

  if (typeof parsed.poll_interval_min !== "number") {
    throw new ConfigError("Config field 'poll_interval_min' must be a number");
  }
  if (typeof parsed.classifier_model !== "string") {
    throw new ConfigError("Config field 'classifier_model' must be a string");
  }
  const search_roots = validateStringArray(parsed.search_roots, "search_roots");
  const search_excludes = validateStringArray(parsed.search_excludes, "search_excludes");

  const defaults: ConfigDefaults = { ...DEFAULT_DEFAULTS, ...defaultsRaw };

  return {
    repos,
    defaults,
    poll_interval_min: parsed.poll_interval_min,
    classifier_model: parsed.classifier_model,
    search_roots,
    search_excludes,
  };
}

export interface ResolvedRepoFlags {
  auto_fix_linting: boolean;
  auto_fix_bugs: boolean;
  auto_push: boolean;
}

export function resolveRepoFlags(repo: RepoConfig, defaults: ConfigDefaults): ResolvedRepoFlags {
  return {
    auto_fix_linting: repo.auto_fix_linting ?? defaults.auto_fix_linting,
    auto_fix_bugs: repo.auto_fix_bugs ?? defaults.auto_fix_bugs,
    auto_push: repo.auto_push ?? defaults.auto_push,
  };
}
