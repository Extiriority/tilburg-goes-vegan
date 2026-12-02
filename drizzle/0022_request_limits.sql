CREATE TABLE request_limits (
  key TEXT PRIMARY KEY NOT NULL,
  attempts INTEGER NOT NULL CHECK(attempts > 0),
  expires_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX request_limits_expiry ON request_limits(expires_at);
