import express from "express";

import {
  deleteNotification,
  getNotifications,
  markAllAsRead,
  markAsRead,
} from "../controllers/notification.controller.js";
import { requireUser } from "../middleware/auth.middleware.js";
import {
  interactionLimiter,
  readLimiter,
} from "../middleware/rateLimit.middleware.js";

const router = express.Router();

router.use(requireUser);

router.get("/", readLimiter, getNotifications);
router.patch("/read-all", interactionLimiter, markAllAsRead);
router.patch("/:id/read", interactionLimiter, markAsRead);
router.delete("/:id", interactionLimiter, deleteNotification);

export default router;
