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

export type SupportedImageMime = "image/jpeg" | "image/png" | "image/webp";

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export interface UploadResult {
  url: string;
  provider: "cloudinary" | "s3" | "local";
}

function normalizeDeclaredMime(mime: string): SupportedImageMime | null {
  const normalized = mime.trim().toLowerCase();
  if (normalized === "image/jpeg" || normalized === "image/jpg") {
    return "image/jpeg";
  }
  if (normalized === "image/png") {
    return "image/png";
  }
  if (normalized === "image/webp") {
    return "image/webp";
  }
  return null;
}

/**
 * Inspects leading file magic bytes to verify genuine JPEG, PNG, or WebP images.
 * Rejects spoofed MIME types, SVG/HTML/script text payloads, and unsupported binaries.
 */
export function detectImageMimeFromMagicBytes(
  buffer: Buffer
): SupportedImageMime | null {
  if (buffer.length < 12) {
    return null;
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // WebP: "RIFF" (0..3) + "WEBP" (8..11)
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

export function validateImageUploadBytes(
  buffer: Buffer,
  declaredMime?: string
): SupportedImageMime {
  if (buffer.length === 0) {
    throw new Error("Uploaded image file is empty.");
  }
  if (buffer.length > MAX_FILE_BYTES) {
    throw new Error("Evidence photo must be under 5 MB.");
  }

  const detectedMime = detectImageMimeFromMagicBytes(buffer);
  if (!detectedMime) {
    throw new Error(
      "Invalid image file signature. Only genuine JPG, PNG, or WebP images are supported."
    );
  }

  if (declaredMime && declaredMime.trim().length > 0) {
    const normalizedDeclared = normalizeDeclaredMime(declaredMime);
    if (!normalizedDeclared || normalizedDeclared !== detectedMime) {
      throw new Error(
        "Uploaded file content does not match its declared image type."
      );
    }
  }

  return detectedMime;
}

function extensionForMime(mime: SupportedImageMime): string {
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
  if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
    throw new Error("Only JPG, PNG, or WebP images are supported.");
  }
  if (file.size === 0) {
    throw new Error("Uploaded image file is empty.");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("Evidence photo must be under 5 MB.");
  }

  const arrayBuf = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuf);
  const verifiedMime = validateImageUploadBytes(buffer, file.type);
  const ext = extensionForMime(verifiedMime);
  const filename = `report-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;

  // 1. Cloudinary upload if configured
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (cloudName && (uploadPreset || (apiKey && apiSecret))) {
    const form = new FormData();
    form.append("file", new Blob([buffer], { type: verifiedMime }), filename);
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
        ContentType: verifiedMime,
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
