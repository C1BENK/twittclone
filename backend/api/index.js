import { connectDB } from "../src/config/db.js";
import { app } from "../src/server.js";

// Vercel serverless entry point. The platform sets VERCEL=1, which makes
// src/server.js skip app.listen (see the guard there). Each invocation
// ensures the cached MongoDB connection is ready, then hands the request
// to the Express app. Local development keeps using `npm start`.
//
// Public diagnostic routes skip the DB connection so they stay usable when
// MongoDB is unreachable or env vars are missing (the usual cause of an
// opaque 500 on the first Vercel deploy).
const PUBLIC_PATHS = new Set(["/", "/api/health"]);

export default async (req, res) => {
  const path = req.url?.split("?")[0];

  if (!PUBLIC_PATHS.has(path)) {
    try {
      await connectDB();
    } catch (error) {
      console.error("Database connection failed:", error.message);

      // Plain Node response API (res.status().json() is a Vercel helper
      // that is not present on a raw ServerResponse).
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json");
      return res.end(
        JSON.stringify({
          error:
            "Database connection failed. Check MONGO_URI env var and Atlas Network Access.",
        })
      );
    }
  }

  return app(req, res);
};
