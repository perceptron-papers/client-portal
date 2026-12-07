import "server-only";
import postgres from "postgres";

// Lazy: Next imports route modules at build time, before floo injects the
// managed-service env into the running service.
let client: ReturnType<typeof postgres> | null = null;

export function db(): ReturnType<typeof postgres> {
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("Missing DATABASE_URL. floo injects managed Postgres credentials into the service.");
    client = postgres(url, { max: 5 });
  }
  return client;
}

export type FileRow = {
  id: string;
  owner_id: string;
  owner_email: string;
  project: string;
  name: string;
  size: number;
  s3_key: string;
  created_at: string;
};
