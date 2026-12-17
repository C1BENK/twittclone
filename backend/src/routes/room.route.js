import express from "express";

import {
  createRoom,
  createRoomMessage,
  deleteRoomMessage,
  getRoomBySlug,
  getRoomMessages,
  getRooms,
} from "../controllers/room.controller.js";
import { requireUser } from "../middleware/auth.middleware.js";
import {
  interactionLimiter,
  readLimiter,
  writeLimiter,
} from "../middleware/rateLimit.middleware.js";

const router = express.Router();

router.use(requireUser);

router.get("/", readLimiter, getRooms);
router.post("/", writeLimiter, createRoom);
router.get("/:slug", readLimiter, getRoomBySlug);
router.get("/:slug/messages", readLimiter, getRoomMessages);
router.post("/:slug/messages", interactionLimiter, createRoomMessage);
router.delete("/messages/:id", interactionLimiter, deleteRoomMessage);

export default router;
