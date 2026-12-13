import express from "express";

import {
  getCurrentUser,
  getSuggestedUsers,
  getUserProfile,
  searchUsers,
  syncUser,
  toggleFollow,
  updateProfile,
} from "../controllers/user.controller.js";
import { requireAuth, requireUser } from "../middleware/auth.middleware.js";
import {
  interactionLimiter,
  readLimiter,
  searchLimiter,
  writeLimiter,
} from "../middleware/rateLimit.middleware.js";

const router = express.Router();

router.post("/sync", requireAuth, syncUser);

router.get("/me", requireUser, getCurrentUser);
router.patch("/me", requireUser, writeLimiter, updateProfile);

router.get("/search", requireUser, searchLimiter, searchUsers);
router.get("/suggested", requireUser, readLimiter, getSuggestedUsers);

router.get("/profile/:username", requireUser, readLimiter, getUserProfile);
router.post("/follow/:id", requireUser, interactionLimiter, toggleFollow);

export default router;
