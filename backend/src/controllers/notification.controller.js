import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import Notification from "../models/notification.model.js";
import { PUBLIC_USER_FIELDS, serializeNotification } from "../utils/serialize.js";
import { getPagination, paginationMeta } from "../utils/pagination.js";

const populateNotification = [
  { path: "from", select: PUBLIC_USER_FIELDS },
  { path: "post", select: "content image createdAt" },
  { path: "comment", select: "content createdAt" },
  { path: "thread", select: "title category createdAt" },
  { path: "threadReply", select: "body createdAt" },
  { path: "room", select: "name slug" },
  { path: "roomMessage", select: "content code createdAt" },
];

export const getNotifications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { to: req.currentUser._id };

  const [total, unreadCount, notifications] = await Promise.all([
    Notification.countDocuments(filter),
    Notification.countDocuments({ ...filter, read: false }),
    Notification.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate(populateNotification),
  ]);

  return res.status(200).json({
    notifications: notifications.map(serializeNotification),
    unreadCount,
    pagination: paginationMeta({ page, limit, total }),
  });
});

export const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { to: req.currentUser._id, read: false },
    { $set: { read: true } }
  );

  return res.status(200).json({ message: "Notifications marked as read" });
});

export const markAsRead = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid notification id" });
  }

  const notification = await Notification.findOneAndUpdate(
    { _id: id, to: req.currentUser._id },
    { $set: { read: true } },
    { new: true }
  );

  if (!notification) {
    return res.status(404).json({ error: "Notification not found" });
  }

  return res.status(200).json({ notification: serializeNotification(notification) });
});

export const deleteNotification = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid notification id" });
  }

  const notification = await Notification.findOneAndDelete({
    _id: id,
    to: req.currentUser._id,
  });

  if (!notification) {
    return res.status(404).json({ error: "Notification not found" });
  }

  return res.status(200).json({ message: "Notification deleted", notificationId: id });
});
