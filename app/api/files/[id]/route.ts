import { db, type FileRow } from "@/lib/db";
import { callerFrom } from "@/lib/reader";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });
}

/**
 * One file's metadata. A file that belongs to another client returns the
 * same 404 as a file that does not exist: existence is not leaked across
 * tenants.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  let caller;
  try {
    caller = await callerFrom(request);
  } catch {
    return json({ error: "unauthorized" }, 401);
  }
  const { id } = await params;
  const [row] = await db()<FileRow[]>`
    SELECT id, owner_id, owner_email, project, name, size, s3_key, created_at
    FROM files WHERE id = ${id} AND owner_id = ${caller.id}
  `;
  if (!row) return json({ error: "not found" }, 404);
  return json({ id: row.id, project: row.project, name: row.name, size: row.size, created_at: row.created_at });
}
