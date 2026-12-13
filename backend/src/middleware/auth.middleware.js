import { getAuth } from "@clerk/express";
import asyncHandler from "express-async-handler";

import User from "../models/user.model.js";

export const requireAuth = (req, res, next) => {
  const { userId } = getAuth(req);

  if (!userId) {
    return res.status(401).json({ error: "Authentication required" });
  }

  req.authUserId = userId;
  return next();
};

export const requireUser = asyncHandler(async (req, res, next) => {
  const { userId } = getAuth(req);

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
