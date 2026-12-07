import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("Missing DATABASE_URL. floo injects managed Postgres credentials into the service.");
}

const client = postgres(url, { max: 1 });
try {
  await client`
    CREATE TABLE IF NOT EXISTS files (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      owner_id text NOT NULL,
      owner_email text NOT NULL,
      project text NOT NULL,
      name text NOT NULL,
      size integer NOT NULL,
      s3_key text NOT NULL UNIQUE,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `;
  await client`CREATE INDEX IF NOT EXISTS files_owner_idx ON files (owner_id)`;
  console.log("migrate: files table ready");
} finally {
  await client.end();
}
