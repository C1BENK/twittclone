import express from "express";

import {
  createContribution,
  deleteContribution,
  getContributions,
  toggleContributionVote,
} from "../controllers/contribution.controller.js";
import { requireUser } from "../middleware/auth.middleware.js";
import {
  interactionLimiter,
  readLimiter,
  writeLimiter,
} from "../middleware/rateLimit.middleware.js";

const router = express.Router();

router.use(requireUser);

router.get("/", readLimiter, getContributions);
router.post("/", writeLimiter, createContribution);
router.post("/:id/vote", interactionLimiter, toggleContributionVote);
router.delete("/:id", writeLimiter, deleteContribution);

export default router;
