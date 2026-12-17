import express from "express";

import {
  createCollab,
  deleteCollab,
  getCollabs,
  toggleCollabInterest,
  toggleCollabStatus,
} from "../controllers/collab.controller.js";
import { requireUser } from "../middleware/auth.middleware.js";
import {
  interactionLimiter,
  readLimiter,
  writeLimiter,
} from "../middleware/rateLimit.middleware.js";

const router = express.Router();

router.use(requireUser);

router.get("/", readLimiter, getCollabs);
router.post("/", writeLimiter, createCollab);
router.post("/:id/interest", interactionLimiter, toggleCollabInterest);
router.patch("/:id/status", writeLimiter, toggleCollabStatus);
router.delete("/:id", writeLimiter, deleteCollab);

export default router;
