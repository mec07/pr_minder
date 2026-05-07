import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { connectionStringFromEnv, DbConfigError } from "../../src/lib/db";

describe("connectionStringFromEnv", () => {
  const ORIGINAL = process.env.PR_MINDER_DATABASE_URL;

  beforeEach(() => {
    delete process.env.PR_MINDER_DATABASE_URL;
  });

  afterEach(() => {
    if (ORIGINAL === undefined) delete process.env.PR_MINDER_DATABASE_URL;
    else process.env.PR_MINDER_DATABASE_URL = ORIGINAL;
  });

  it("returns the value of PR_MINDER_DATABASE_URL when set", () => {
    process.env.PR_MINDER_DATABASE_URL = "postgres://u:p@h:5432/db";
    expect(connectionStringFromEnv()).toBe("postgres://u:p@h:5432/db");
  });

  it("throws DbConfigError when the env var is unset", () => {
    expect(() => connectionStringFromEnv()).toThrow(DbConfigError);
  });

  it("throws DbConfigError when the env var is empty", () => {
    process.env.PR_MINDER_DATABASE_URL = "";
    expect(() => connectionStringFromEnv()).toThrow(DbConfigError);
  });
});
