import { connectDB } from "../src/config/db.js";
import { app } from "../src/server.js";

// Vercel serverless entry point. The platform sets VERCEL=1, which makes
// src/server.js skip app.listen (see the guard there). Each invocation
// ensures the cached MongoDB connection is ready, then hands the request
// to the Express app. Local development keeps using `npm start`.
export default async (req, res) => {
  await connectDB();
  return app(req, res);
};
