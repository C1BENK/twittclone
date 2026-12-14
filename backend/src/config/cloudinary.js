import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ENV } from "./env.js";

const uploadsDir = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "uploads"
);

export const UPLOADS_DIR = uploadsDir;

const LOCAL_PREFIX = "local:";

// Local-disk fallback used when Cloudinary rejects the upload (e.g. an API
// key without the create/upload permission). Files are served from /uploads.
export const saveImageLocally = async (buffer, mimetype = "image/jpeg") => {
  await fs.mkdir(uploadsDir, { recursive: true });

  const extension = mimetype.split("/")[1]?.replace("jpeg", "jpg") || "jpg";
  const fileName = `${Date.now()}-${crypto.randomUUID()}.${extension}`;

  await fs.writeFile(path.join(uploadsDir, fileName), buffer);

  return { fileName, publicId: `${LOCAL_PREFIX}${fileName}` };
};

const CLOUDINARY_API = `https://api.cloudinary.com/v1_1/${ENV.CLOUDINARY_CLOUD_NAME}`;

// Cloudinary signature: SHA1 of the alphabetically sorted "key=value" pairs
// joined with "&", with the API secret appended. Signing manually (instead
// of the SDK upload stream) keeps the signed string identical to what is
// sent, so serialization quirks cannot cause "Invalid Signature" errors.
const signParams = (params) => {
  const stringToSign = Object.entries(params)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("&");

  return crypto
    .createHash("sha1")
    .update(stringToSign + ENV.CLOUDINARY_API_SECRET)
    .digest("hex");
};

const cloudinaryPost = async (endpoint, form) => {
  const response = await fetch(`${CLOUDINARY_API}${endpoint}`, {
    method: "POST",
    body: form,
  });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data?.error?.message || `Cloudinary request failed (${response.status})`
    );
  }

  return data;
};

// Signed upload. The API secret never leaves the server; this is the only
// upload mode allowed in production.
const uploadSigned = async (buffer, folder) => {
  const timestamp = Math.floor(Date.now() / 1000);
  const transformation = "w_1600,h_1600,c_limit,q_auto,f_auto";
  const params = {
    folder,
    public_id: `post_${Date.now()}_${crypto.randomUUID()}`,
    timestamp: String(timestamp),
    transformation,
  };

  const form = new FormData();
  form.append("file", new Blob([buffer]), `post-${Date.now()}.jpg`);
  form.append("api_key", ENV.CLOUDINARY_API_KEY);
  form.append("folder", params.folder);
  form.append("public_id", params.public_id);
  form.append("timestamp", params.timestamp);
  form.append("transformation", params.transformation);
  form.append("signature", signParams(params));

  return cloudinaryPost("/image/upload", form);
};

// Unsigned upload through an upload preset. Works even when the API key has
// no upload ("create") permission, as long as the preset's signing mode is
// Unsigned in the Cloudinary console. Development only: anyone who learns
// the cloud name + preset name can upload to the cloud.
const uploadUnsigned = async (buffer, folder) => {
  const form = new FormData();

  form.append(
    "file",
    new Blob([buffer], { type: "image/jpeg" }),
    `post-${Date.now()}.jpg`
  );
  form.append("upload_preset", ENV.CLOUDINARY_UPLOAD_PRESET);
  form.append("folder", folder);
  form.append("public_id", `post_${Date.now()}_${crypto.randomUUID()}`);

  return cloudinaryPost("/image/upload", form);
};

export const uploadImageBuffer = async (buffer, folder = "x-clone/posts") => {
  try {
    return await uploadSigned(buffer, folder);
  } catch (signedError) {
    // The unsigned preset is a development convenience only. In production
    // uploads must be signed with the API secret, never preset-based.
    if (ENV.NODE_ENV === "production") throw signedError;

    console.error(
      "Signed Cloudinary upload failed, trying unsigned preset:",
      signedError.message
    );

    return uploadUnsigned(buffer, folder);
  }
};

const destroyCloudinaryImage = async (publicId) => {
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { public_id: publicId, timestamp: String(timestamp) };

  const form = new FormData();
  form.append("api_key", ENV.CLOUDINARY_API_KEY);
  form.append("public_id", params.public_id);
  form.append("timestamp", params.timestamp);
  form.append("signature", signParams(params));

  return cloudinaryPost("/image/destroy", form);
};

export const destroyImage = async (publicId) => {
  if (!publicId) return;

  if (publicId.startsWith(LOCAL_PREFIX)) {
    const fileName = path.basename(publicId.slice(LOCAL_PREFIX.length));

    try {
      await fs.unlink(path.join(uploadsDir, fileName));
    } catch (error) {
      if (error.code !== "ENOENT") {
        console.error("Failed to delete local image:", error.message);
      }
    }

    return;
  }

  try {
    await destroyCloudinaryImage(publicId);
  } catch (error) {
    console.error("Failed to delete Cloudinary image:", error.message);
  }
};
