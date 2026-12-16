import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export interface UploadResult {
  url: string;
  provider: "cloudinary" | "s3" | "local";
}

function extensionForMime(mime: string): string {
  switch (mime) {
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    default:
      return "jpg";
  }
}

export async function uploadEvidencePhoto(file: File): Promise<UploadResult> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error("Only JPG, PNG, or WebP images are supported.");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("Evidence photo must be under 5 MB.");
  }

  const arrayBuf = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuf);
  const ext = extensionForMime(file.type);
  const filename = `report-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;

  // 1. Cloudinary upload if configured
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (cloudName && (uploadPreset || (apiKey && apiSecret))) {
    const form = new FormData();
    form.append("file", new Blob([buffer], { type: file.type }), filename);
    form.append("folder", "glowsure/reports");

    if (apiKey && apiSecret) {
      const timestamp = Math.floor(Date.now() / 1000);
      const toSign = `folder=glowsure/reports&timestamp=${timestamp}${apiSecret}`;
      const signature = crypto.createHash("sha1").update(toSign).digest("hex");
      form.append("api_key", apiKey);
      form.append("timestamp", String(timestamp));
      form.append("signature", signature);
    } else if (uploadPreset) {
      form.append("upload_preset", uploadPreset);
    }

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: "POST",
      body: form,
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Cloudinary upload failed: ${text}`);
    }
    const data = (await res.json()) as { secure_url: string };
    return { url: data.secure_url, provider: "cloudinary" };
  }

  // 2. S3-compatible upload (AWS S3, Cloudflare R2, Supabase Storage S3)
  const s3Bucket = process.env.S3_BUCKET;
  const s3AccessKey = process.env.S3_ACCESS_KEY_ID;
  const s3SecretKey = process.env.S3_SECRET_ACCESS_KEY;

  if (s3Bucket && s3AccessKey && s3SecretKey) {
    const region = process.env.S3_REGION || "ap-south-1";
    const endpoint = process.env.S3_ENDPOINT || undefined;
    const key = `reports/${filename}`;

    const client = new S3Client({
      region,
      endpoint,
      forcePathStyle: Boolean(endpoint),
      credentials: {
        accessKeyId: s3AccessKey,
        secretAccessKey: s3SecretKey,
      },
    });

    await client.send(
      new PutObjectCommand({
        Bucket: s3Bucket,
        Key: key,
        Body: buffer,
        ContentType: file.type,
      })
    );

    const publicBase = process.env.S3_PUBLIC_URL?.replace(/\/+$/, "");
    const url = publicBase
      ? `${publicBase}/${key}`
      : `https://${s3Bucket}.s3.${region}.amazonaws.com/${key}`;

    return { url, provider: "s3" };
  }

  // 3. Local development fallback under public/uploads/reports
  const uploadDir = path.join(process.cwd(), "public", "uploads", "reports");
  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(path.join(uploadDir, filename), buffer);

  return {
    url: `/uploads/reports/${filename}`,
    provider: "local",
  };
}
