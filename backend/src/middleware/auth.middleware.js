import { getAuth } from "@clerk/express";
import asyncHandler from "express-async-handler";

import User from "../models/user.model.js";
import { verifyAdminToken } from "../utils/adminAuth.js";

const getBearerToken = (req) => {
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ") ? header.slice("Bearer ".length) : null;
};

const getClerkAuth = (req) => {
  try {
    return getAuth(req);
  } catch {
    return {};
  }
};

export const requireAuth = (req, res, next) => {
  const admin = verifyAdminToken(getBearerToken(req));

  if (admin) {
    req.authUserId = admin.sub;
    req.isAdmin = true;
    return next();
  }

  const { userId } = getClerkAuth(req);

  if (!userId) {
    return res.status(401).json({ error: "Authentication required" });
  }

  req.authUserId = userId;
  return next();
};

export const requireUser = asyncHandler(async (req, res, next) => {
  const admin = verifyAdminToken(getBearerToken(req));

  if (admin) {
    const user = await User.findOne({ clerkId: admin.sub });

    if (!user) {
      return res.status(404).json({ error: "Admin account is not seeded yet" });
    }

    req.currentUser = user;
    req.isAdmin = true;
    return next();
  }

  const { userId } = getClerkAuth(req);

  if (!userId) {
    return res.status(401).json({ error: "Authentication required" });
  }

  const user = await User.findOne({ clerkId: userId });

  if (!user) {
    return res.status(404).json({ error: "User not found. Please sync your account." });
  }

  req.currentUser = user;
  return next();
});
