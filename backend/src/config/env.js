import dotenv from "dotenv";

dotenv.config();

export const ENV = {
  PORT: Number(process.env.PORT) || 5001,
  NODE_ENV: process.env.NODE_ENV || "development",
  MONGO_URI: process.env.MONGO_URI,
  CLERK_PUBLISHABLE_KEY: process.env.CLERK_PUBLISHABLE_KEY,
  CLERK_SECRET_KEY: process.env.CLERK_SECRET_KEY,
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
  CLOUDINARY_UPLOAD_PRESET: process.env.CLOUDINARY_UPLOAD_PRESET || "ml_default",
  CORS_ORIGIN: process.env.CORS_ORIGIN || "",
  TRUST_PROXY: process.env.TRUST_PROXY === "true",
  // Set automatically by the Vercel runtime ("1" inside serverless functions).
  VERCEL: process.env.VERCEL === "1",
};

const REQUIRED_KEYS = ["MONGO_URI", "CLERK_SECRET_KEY", "CLERK_PUBLISHABLE_KEY"];

export const validateEnv = () => {
  const missing = REQUIRED_KEYS.filter((key) => !ENV[key]);

  // On Vercel, throwing at import time becomes an opaque
  // FUNCTION_INVOCATION_FAILED 500. Return the list instead so /api/health
  // can report exactly which variables are missing. Locally, fail fast.
  if (missing.length > 0 && !ENV.VERCEL) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  return missing;
};
