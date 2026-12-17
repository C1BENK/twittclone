import express from "express";

import {
  createSnippet,
  deleteSnippet,
  getSnippetById,
  getSnippets,
  likeSnippet,
} from "../controllers/snippet.controller.js";
import { requireUser } from "../middleware/auth.middleware.js";
import {
  interactionLimiter,
  readLimiter,
  writeLimiter,
} from "../middleware/rateLimit.middleware.js";

const router = express.Router();

router.use(requireUser);

router.get("/", readLimiter, getSnippets);
router.post("/", writeLimiter, createSnippet);
router.get("/:id", readLimiter, getSnippetById);
router.post("/:id/like", interactionLimiter, likeSnippet);
router.delete("/:id", writeLimiter, deleteSnippet);

export default router;
