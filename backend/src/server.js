import express from "express";
import cors from "cors";
import helmet from "helmet";
import { clerkMiddleware } from "@clerk/express";

import { UPLOADS_DIR } from "./config/cloudinary.js";
import { ENV, validateEnv } from "./config/env.js";
import { connectDB, disconnectDB } from "./config/db.js";
import { errorHandler, notFound } from "./middleware/error.middleware.js";
import { apiLimiter } from "./middleware/rateLimit.middleware.js";
import adminRoutes from "./routes/admin.route.js";
import collabRoutes from "./routes/collab.route.js";
import commentRoutes from "./routes/comment.route.js";
import contributionRoutes from "./routes/contribution.route.js";
import forumRoutes from "./routes/forum.route.js";
import notificationRoutes from "./routes/notification.route.js";
import postRoutes from "./routes/post.route.js";
import roomRoutes from "./routes/room.route.js";
import snippetRoutes from "./routes/snippet.route.js";
import userRoutes from "./routes/user.route.js";

validateEnv();

const app = express();
const allowedOrigins = ENV.CORS_ORIGIN.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (ENV.TRUST_PROXY) {
  app.set("trust proxy", 1);
}

app.disable("x-powered-by");
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(
  cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : true,
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
// Only attach Clerk auth when keys are configured. On Vercel with missing
// env vars this keeps public routes (/, /api/health) alive for diagnosis;
// protected routes then fail through the normal auth error handling.
if (ENV.CLERK_SECRET_KEY || ENV.CLERK_PUBLISHABLE_KEY) {
  app.use(clerkMiddleware());
}

app.get("/", (_req, res) => res.json({ status: "ok", service: "devora-api" }));
app.get("/api/health", (_req, res) => {
  const missingEnv = validateEnv();

  return res.json({
    status: missingEnv.length > 0 ? "degraded" : "ok",
    uptime: process.uptime(),
    environment: ENV.NODE_ENV,
    vercel: ENV.VERCEL,
    ...(missingEnv.length > 0 ? { missingEnv } : {}),
  });
});

// Locally stored post images (fallback when Cloudinary upload is unavailable).
app.use("/uploads", express.static(UPLOADS_DIR));

// Hidden admin login (own strict rate limiter, mounted outside the global one).
app.use("/api/admin", adminRoutes);

app.use("/api", apiLimiter);
app.use("/api/users", userRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/comments", commentRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/snippets", snippetRoutes);
app.use("/api/forum", forumRoutes);
app.use("/api/collab", collabRoutes);
app.use("/api/contributions", contributionRoutes);

app.use(notFound);
app.use(errorHandler);

let server;

const startServer = async () => {
  try {
    await connectDB();
    server = app.listen(ENV.PORT, () => {
      console.log(`Server running on port ${ENV.PORT} (${ENV.NODE_ENV})`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  console.log(`${signal} received, shutting down gracefully`);

  if (server) {
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });

    setTimeout(() => process.exit(1), 10000).unref();
  } else {
    await disconnectDB();
    process.exit(0);
  }
};

// On Vercel the platform invokes the exported app per request (see
// api/index.js); there is no long-lived server to listen on or shut down.
// Locally (npm start) behavior is unchanged.
if (!ENV.VERCEL) {
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("unhandledRejection", (reason) => {
    console.error("Unhandled promise rejection:", reason);
  });

  startServer();
}

export { app };

// Vercel's builder also auto-detects this file as a server entry point
// for the "/" path and invokes it directly, which requires a default
// export holding the Express handler. Without it, "/" fails with
// FUNCTION_INVOCATION_FAILED ("Invalid export found in module").
export default app;
