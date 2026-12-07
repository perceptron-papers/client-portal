import { randomUUID } from "node:crypto";
import { db, type FileRow } from "@/lib/db";
import { callerFrom } from "@/lib/reader";
import { putObject } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });
}

/** List the signed-in client's own files. Never anyone else's. */
export async function GET(request: Request): Promise<Response> {
  let caller;
  try {
    caller = await callerFrom(request);
  } catch {
    return json({ error: "unauthorized" }, 401);
  }
  const rows = await db()<FileRow[]>`
    SELECT id, owner_id, owner_email, project, name, size, s3_key, created_at
    FROM files WHERE owner_id = ${caller.id} ORDER BY created_at
  `;
  return json({
    caller: { id: caller.id, email: caller.email, emailVerified: caller.emailVerified },
    files: rows.map((r) => ({ id: r.id, project: r.project, name: r.name, size: r.size, created_at: r.created_at })),
  });
}

/** Upload one file into the signed-in client's own project space. */
export async function POST(request: Request): Promise<Response> {
  let caller;
  try {
    caller = await callerFrom(request);
  } catch {
    return json({ error: "unauthorized" }, 401);
  }
  const form = await request.formData();
  const file = form.get("file");
  const project = String(form.get("project") ?? "").trim();
  if (!(file instanceof File) || !project) return json({ error: "file and project are required" }, 400);
  const body = Buffer.from(await file.arrayBuffer());
  const safeName = file.name.replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 120) || "file";
  // The object key is namespaced by the caller's account id from the verified
  // token, never by anything the client submitted.
  const key = `u/${caller.id}/${randomUUID()}-${safeName}`;
  await putObject(key, body, file.type || "application/octet-stream");
  const [row] = await db()<FileRow[]>`
    INSERT INTO files (owner_id, owner_email, project, name, size, s3_key)
    VALUES (${caller.id}, ${caller.email}, ${project}, ${file.name}, ${body.length}, ${key})
    RETURNING id, owner_id, owner_email, project, name, size, s3_key, created_at
  `;
  return json({ id: row.id, project: row.project, name: row.name, size: row.size, s3_key: row.s3_key }, 201);
}
