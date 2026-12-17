import express from "express";

import {
  createThread,
  createThreadReply,
  deleteThread,
  deleteThreadReply,
  getThreadById,
  getThreadReplies,
  getThreads,
  likeThread,
  toggleThreadSolved,
} from "../controllers/forum.controller.js";
import { requireUser } from "../middleware/auth.middleware.js";
import {
  interactionLimiter,
  readLimiter,
  writeLimiter,
} from "../middleware/rateLimit.middleware.js";

const router = express.Router();

router.use(requireUser);

router.get("/threads", readLimiter, getThreads);
router.post("/threads", writeLimiter, createThread);
router.get("/threads/:id", readLimiter, getThreadById);
router.post("/threads/:id/like", interactionLimiter, likeThread);
router.post("/threads/:id/solved", writeLimiter, toggleThreadSolved);
router.delete("/threads/:id", writeLimiter, deleteThread);
router.get("/threads/:id/replies", readLimiter, getThreadReplies);
router.post("/threads/:id/replies", interactionLimiter, createThreadReply);
router.delete("/replies/:id", interactionLimiter, deleteThreadReply);

export default router;
