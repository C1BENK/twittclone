import express from "express";

import {
  createPost,
  deletePost,
  getPostById,
  getPosts,
  getUserPosts,
  likePost,
  searchPosts,
} from "../controllers/post.controller.js";
import { requireUser } from "../middleware/auth.middleware.js";
import {
  interactionLimiter,
  readLimiter,
  searchLimiter,
  writeLimiter,
} from "../middleware/rateLimit.middleware.js";
import upload from "../middleware/upload.middleware.js";

const router = express.Router();

router.use(requireUser);

router.get("/", readLimiter, getPosts);
router.get("/search", searchLimiter, searchPosts);
router.get("/user/:username", readLimiter, getUserPosts);
router.get("/:id", readLimiter, getPostById);

router.post("/", writeLimiter, upload.single("image"), createPost);
router.post("/:id/like", interactionLimiter, likePost);
router.delete("/:id", writeLimiter, deletePost);

export default router;
