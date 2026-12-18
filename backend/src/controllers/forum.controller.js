import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import { ROOM_TOPICS } from "../models/room.model.js";
import Notification from "../models/notification.model.js";
import Thread from "../models/thread.model.js";
import ThreadReply from "../models/threadReply.model.js";
import { createNotification } from "../utils/notification.js";
import { getPagination, paginationMeta } from "../utils/pagination.js";
import { escapeRegex } from "../utils/regex.js";
import { sanitizeList } from "../utils/sanitize.js";
import {
  PUBLIC_USER_FIELDS,
  serializeThread,
  serializeThreadReply,
} from "../utils/serialize.js";

const populateThreadUser = { path: "user", select: PUBLIC_USER_FIELDS };
const populateReplyUser = { path: "user", select: PUBLIC_USER_FIELDS };

const normalizeCategory = (category) =>
  ROOM_TOPICS.includes(category) ? category : "general";

export const getThreads = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  const category =
    typeof req.query.category === "string" ? req.query.category.trim().toLowerCase() : "";
  const query = typeof req.query.q === "string" ? req.query.q.trim() : "";

  if (category && category !== "all" && ROOM_TOPICS.includes(category)) {
    filter.category = category;
  }

  if (query.length >= 2) {
    const regex = new RegExp(escapeRegex(query), "i");
    filter.$or = [{ title: regex }, { body: regex }, { tags: regex }];
  }

  const [total, threads] = await Promise.all([
    Thread.countDocuments(filter),
    Thread.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate(populateThreadUser),
  ]);

  return res.status(200).json({
    threads: threads.map((thread) => serializeThread(thread, req.currentUser._id)),
    pagination: paginationMeta({ page, limit, total }),
  });
});

export const getThreadById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid thread id" });
  }

  const thread = await Thread.findByIdAndUpdate(
    id,
    { $inc: { viewsCount: 1 } },
    { new: true }
  ).populate(populateThreadUser);

  if (!thread) {
    return res.status(404).json({ error: "Thread not found" });
  }

  return res.status(200).json({
    thread: serializeThread(thread, req.currentUser._id),
  });
});

export const createThread = asyncHandler(async (req, res) => {
  const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
  const body = typeof req.body.body === "string" ? req.body.body.trim() : "";
  const category = normalizeCategory(
    typeof req.body.category === "string" ? req.body.category.trim().toLowerCase() : ""
  );
  const tags = sanitizeList(req.body.tags, { maxItems: 6, maxLength: 20, lowercase: true });

  if (title.length < 5 || title.length > 140) {
    return res.status(400).json({ error: "Title must be 5-140 characters" });
  }

  if (body.length < 5 || body.length > 5000) {
    return res.status(400).json({ error: "Body must be 5-5000 characters" });
  }

  const thread = await Thread.create({
    user: req.currentUser._id,
    title,
    body,
    category,
    tags,
  });

  await thread.populate(populateThreadUser);

  return res.status(201).json({
    thread: serializeThread(thread, req.currentUser._id),
  });
});

export const likeThread = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid thread id" });
  }

  const thread = await Thread.findById(id).select("likes");

  if (!thread) {
    return res.status(404).json({ error: "Thread not found" });
  }

  const isLiked = thread.likes.some(
    (userId) => userId.toString() === req.currentUser._id.toString()
  );

  const pipeline = isLiked
    ? [{ $set: { likes: { $setDifference: [{ $ifNull: ["$likes", []] }, [req.currentUser._id]] } } }]
    : [{ $set: { likes: { $setUnion: [{ $ifNull: ["$likes", []] }, [req.currentUser._id]] } } }];

  pipeline.push({ $set: { likesCount: { $size: "$likes" } } });

  const updated = await Thread.findByIdAndUpdate(thread._id, pipeline, {
    new: true,
    select: "likesCount",
    updatePipeline: true,
  });

  return res.status(200).json({
    isLiked: !isLiked,
    likesCount: updated.likesCount,
  });
});

export const toggleThreadSolved = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid thread id" });
  }

  const thread = await Thread.findById(id);

  if (!thread) {
    return res.status(404).json({ error: "Thread not found" });
  }

  if (thread.user.toString() !== req.currentUser._id.toString()) {
    return res.status(403).json({ error: "Only the author can mark a thread as solved" });
  }

  thread.isSolved = !thread.isSolved;
  await thread.save();
  await thread.populate(populateThreadUser);

  return res.status(200).json({
    thread: serializeThread(thread, req.currentUser._id),
  });
});

export const deleteThread = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid thread id" });
  }

  const thread = await Thread.findById(id).select("user");

  if (!thread) {
    return res.status(404).json({ error: "Thread not found" });
  }

  if (thread.user.toString() !== req.currentUser._id.toString() && !req.isAdmin) {
    return res.status(403).json({ error: "You can only delete your own threads" });
  }

  await Promise.all([
    ThreadReply.deleteMany({ thread: thread._id }),
    Notification.deleteMany({ thread: thread._id }),
    Thread.deleteOne({ _id: thread._id }),
  ]);

  return res.status(200).json({ message: "Thread deleted", threadId: thread._id });
});

export const getThreadReplies = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid thread id" });
  }

  const exists = await Thread.exists({ _id: id });

  if (!exists) {
    return res.status(404).json({ error: "Thread not found" });
  }

  const { page, limit, skip } = getPagination(req.query);
  const [total, replies] = await Promise.all([
    ThreadReply.countDocuments({ thread: id }),
    ThreadReply.find({ thread: id })
      .sort({ createdAt: 1, _id: 1 })
      .skip(skip)
      .limit(limit)
      .populate(populateReplyUser),
  ]);

  return res.status(200).json({
    replies: replies.map((reply) => serializeThreadReply(reply)),
    pagination: paginationMeta({ page, limit, total }),
  });
});

export const createThreadReply = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid thread id" });
  }

  const thread = await Thread.findById(id).select("_id user");

  if (!thread) {
    return res.status(404).json({ error: "Thread not found" });
  }

  const body = typeof req.body.body === "string" ? req.body.body.trim() : "";

  if (!body) {
    return res.status(400).json({ error: "Reply cannot be empty" });
  }

  if (body.length > 3000) {
    return res.status(400).json({ error: "Reply must be at most 3000 characters" });
  }

  const reply = await ThreadReply.create({
    thread: thread._id,
    user: req.currentUser._id,
    body,
  });

  await Thread.updateOne({ _id: thread._id }, { $inc: { repliesCount: 1 } });
  await reply.populate(populateReplyUser);
  await createNotification({
    from: req.currentUser._id,
    to: thread.user,
    type: "thread_reply",
    thread: thread._id,
    threadReply: reply._id,
  });

  return res.status(201).json({ reply: serializeThreadReply(reply) });
});

export const deleteThreadReply = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid reply id" });
  }

  const reply = await ThreadReply.findById(id).select("thread user");

  if (!reply) {
    return res.status(404).json({ error: "Reply not found" });
  }

  const thread = await Thread.findById(reply.thread).select("user");
  const isOwner = reply.user.toString() === req.currentUser._id.toString();
  const isThreadOwner = thread?.user?.toString() === req.currentUser._id.toString();

  if (!isOwner && !isThreadOwner && !req.isAdmin) {
    return res.status(403).json({ error: "You can only delete your own replies" });
  }

  await ThreadReply.deleteOne({ _id: reply._id });
  await Thread.updateOne(
    { _id: reply.thread, repliesCount: { $gt: 0 } },
    { $inc: { repliesCount: -1 } }
  );
  await Notification.deleteMany({ threadReply: reply._id });

  return res.status(200).json({ message: "Reply deleted", replyId: reply._id });
});
