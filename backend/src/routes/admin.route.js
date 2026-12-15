import express from "express";
import asyncHandler from "express-async-handler";

import { ENV } from "../config/env.js";
import User from "../models/user.model.js";
import { adminLimiter } from "../middleware/rateLimit.middleware.js";
import {
  ADMIN_CLERK_ID,
  signAdminToken,
  verifyPassword,
} from "../utils/adminAuth.js";
import { serializeUser } from "../utils/serialize.js";

const router = express.Router();

// Hidden admin login: POST /api/admin/login/:username
// The route is deliberately not linked from anywhere in the app. A wrong
// username answers a plain 404 so the endpoint does not confirm which
// usernames exist; a wrong password answers 401 generic. Attempts are
// strictly rate limited per IP (see adminLimiter).
router.post(
  "/login/:username",
  adminLimiter,
  asyncHandler(async (req, res) => {
    const { username } = req.params;

    if (!ENV.ADMIN_USERNAME || username !== ENV.ADMIN_USERNAME) {
      return res.status(404).json({ error: "Not found" });
    }

    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!password || !verifyPassword(password, ENV.ADMIN_PASSWORD_HASH)) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const user = await User.findOne({ clerkId: ADMIN_CLERK_ID });

    if (!user) {
      return res.status(404).json({ error: "Admin account is not seeded yet" });
    }

    return res.status(200).json({
      token: signAdminToken(username),
      user: serializeUser(user, { isPrivate: true }),
    });
  })
);

export default router;
