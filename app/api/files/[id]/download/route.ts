import { db, type FileRow } from "@/lib/db";
import { callerFrom } from "@/lib/reader";
import { getObject } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });
}

/**
 * Download one of the signed-in client's own files. The row lookup is
 * scoped to the caller from the verified token; another client's file id
 * resolves to 404, and the object is only ever read server-side after
 * that check. There is no public or signed URL for the raw object.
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
  const body = await getObject(row.s3_key);
  return new Response(new Uint8Array(body), {
    status: 200,
    headers: {
      "content-type": "application/octet-stream",
      "content-length": String(body.length),
      "content-disposition": `attachment; filename="${row.name.replace(/"/g, "")}"`,
    },
  });
}
