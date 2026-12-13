import express from "express";

import {
  createComment,
  deleteComment,
  getComments,
  likeComment,
} from "../controllers/comment.controller.js";
import { requireUser } from "../middleware/auth.middleware.js";
import {
  interactionLimiter,
  readLimiter,
  writeLimiter,
} from "../middleware/rateLimit.middleware.js";

const router = express.Router();

router.use(requireUser);

router.get("/post/:postId", readLimiter, getComments);
router.post("/post/:postId", writeLimiter, createComment);
router.post("/:id/like", interactionLimiter, likeComment);
router.delete("/:id", writeLimiter, deleteComment);

export default router;
