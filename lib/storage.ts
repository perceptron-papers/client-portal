import "server-only";
import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";

/**
 * File bytes live in floo-managed storage ([managed.files] type = "storage"),
 * which injects STORAGE_BUCKET_FILES and STORAGE_S3_*_FILES. Objects are
 * private: the only read path is this app's owner-checked download route.
 * Lazy: Next imports route modules at build time, before the env exists.
 */
let cached: { s3: S3Client; bucket: string } | null = null;

function storage(): { s3: S3Client; bucket: string } {
  if (cached) return cached;
  const bucket = process.env.STORAGE_BUCKET_FILES;
  const endpoint = process.env.STORAGE_S3_ENDPOINT_FILES;
  const accessKeyId = process.env.STORAGE_S3_ACCESS_KEY_ID_FILES;
  const secretAccessKey = process.env.STORAGE_S3_SECRET_ACCESS_KEY_FILES;
  const region = process.env.STORAGE_S3_REGION_FILES ?? "us-east-1";
  if (!bucket || !endpoint || !accessKeyId || !secretAccessKey) {
    throw new Error("Missing STORAGE_*_FILES env. floo injects managed storage credentials into the service.");
  }
  const s3 = new S3Client({
    endpoint,
    region,
    credentials: { accessKeyId, secretAccessKey },
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  cached = { s3, bucket };
  return cached;
}

export async function putObject(key: string, body: Buffer, contentType: string): Promise<void> {
  const { s3, bucket } = storage();
  await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType }));
}

export async function getObject(key: string): Promise<Buffer> {
  const { s3, bucket } = storage();
  const out = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  if (!out.Body) throw new Error("Object has no body.");
  const chunks: Buffer[] = [];
  for await (const chunk of out.Body as AsyncIterable<Uint8Array>) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks);
}
