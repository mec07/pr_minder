export class DbConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DbConfigError";
  }
}

const ENV_VAR = "PR_MINDER_DATABASE_URL";

export function connectionStringFromEnv(): string {
  const value = process.env[ENV_VAR];
  if (!value) {
    throw new DbConfigError(`${ENV_VAR} is not set. Expected a Postgres connection string.`);
  }
  return value;
}
