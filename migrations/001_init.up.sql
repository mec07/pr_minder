CREATE TABLE pr_runs (
    id              BIGSERIAL PRIMARY KEY,
    started_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    finished_at     TIMESTAMPTZ,
    prs_checked     INTEGER NOT NULL DEFAULT 0,
    actions_taken   INTEGER NOT NULL DEFAULT 0,
    errors          JSONB
);

CREATE TABLE pr_attempts (
    id                 BIGSERIAL PRIMARY KEY,
    run_id             BIGINT REFERENCES pr_runs(id) ON DELETE SET NULL,
    repo               TEXT NOT NULL,
    pr_number          INTEGER NOT NULL,
    head_sha           TEXT NOT NULL,
    failing_checks     JSONB NOT NULL,
    category           TEXT NOT NULL,
    classifier_reason  TEXT,
    action             TEXT NOT NULL,
    outcome            TEXT,
    fix_commit_sha     TEXT,
    fix_pushed         BOOLEAN NOT NULL DEFAULT FALSE,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX pr_attempts_dedup_idx  ON pr_attempts (repo, pr_number, head_sha);
CREATE INDEX pr_attempts_recent_idx ON pr_attempts (created_at DESC);

CREATE TABLE pr_comments_seen (
    id              BIGSERIAL PRIMARY KEY,
    repo            TEXT NOT NULL,
    pr_number       INTEGER NOT NULL,
    comment_id      TEXT NOT NULL,
    comment_type    TEXT NOT NULL,
    author          TEXT NOT NULL,
    created_at_gh   TIMESTAMPTZ NOT NULL,
    seen_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    notified_at     TIMESTAMPTZ,
    UNIQUE (repo, pr_number, comment_id, comment_type)
);
CREATE INDEX pr_comments_seen_pr_idx ON pr_comments_seen (repo, pr_number);

CREATE TABLE local_repos (
    id              BIGSERIAL PRIMARY KEY,
    service         TEXT NOT NULL,
    owner           TEXT NOT NULL,
    repo            TEXT NOT NULL,
    local_path      TEXT,
    discovered_via  TEXT NOT NULL,
    last_verified   TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (service, owner, repo)
);
