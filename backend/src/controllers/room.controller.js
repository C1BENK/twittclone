import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import Room, { ROOM_TOPICS } from "../models/room.model.js";
import Notification from "../models/notification.model.js";
import RoomMessage from "../models/roomMessage.model.js";
import User from "../models/user.model.js";
import { createNotification } from "../utils/notification.js";
import { getPagination, paginationMeta } from "../utils/pagination.js";
import { sanitizeList, slugify } from "../utils/sanitize.js";
import {
  PUBLIC_USER_FIELDS,
  serializeRoom,
  serializeRoomMessage,
} from "../utils/serialize.js";

const DEFAULT_ROOMS = [
  {
    name: "Python",
    slug: "python",
    description: "Diskusi Python, Django, FastAPI, data, dan otomasi.",
    topic: "python",
    accent: "#3776ab",
    icon: "logo-python",
  },
  {
    name: "JavaScript",
    slug: "javascript",
    description: "JavaScript, TypeScript, React, Node.js, dan ekosistem web.",
    topic: "javascript",
    accent: "#f7df1e",
    icon: "logo-javascript",
  },
  {
    name: "Backend",
    slug: "backend",
    description: "API, database, arsitektur server, DevOps, dan keamanan.",
    topic: "backend",
    accent: "#00ba7c",
    icon: "server-outline",
  },
  {
    name: "Frontend",
    slug: "frontend",
    description: "UI/UX, React, CSS, aksesibilitas, dan performa web.",
    topic: "frontend",
    accent: "#ff7a45",
    icon: "color-palette-outline",
  },
];

const TOPIC_ACCENTS = ["#3776ab", "#e2b714", "#3fb950", "#e34f26", "#f7df1e", "#a1a1aa"];

const populateReplyPreview = {
  path: "replyTo",
  select: "content code user",
  populate: { path: "user", select: PUBLIC_USER_FIELDS },
};

// Seeds the four default public rooms on first access. Upserts keep this
// idempotent when two requests race or multiple serverless instances boot.
export const ensureDefaultRooms = async () => {
  await Room.bulkWrite(
    DEFAULT_ROOMS.map((room) => ({
      updateOne: {
        filter: { slug: room.slug },
        update: {
          $setOnInsert: {
            ...room,
            createdBy: null,
            isDefault: true,
            messagesCount: 0,
          },
        },
        upsert: true,
      },
    }))
  );
};

const normalizeTopic = (topic) =>
  ROOM_TOPICS.includes(topic) ? topic : "general";

export const getRooms = asyncHandler(async (_req, res) => {
  await ensureDefaultRooms();

  const rooms = await Room.find().sort({ isDefault: -1, createdAt: 1 });

  return res.status(200).json({
    rooms: rooms.map((room) => serializeRoom(room)),
  });
});

export const createRoom = asyncHandler(async (req, res) => {
  const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
  const description =
    typeof req.body.description === "string" ? req.body.description.trim() : "";
  const topic = normalizeTopic(req.body.topic);

  if (name.length < 3 || name.length > 40) {
    return res.status(400).json({ error: "Room name must be 3-40 characters" });
  }

  if (description.length > 160) {
    return res.status(400).json({ error: "Description must be at most 160 characters" });
  }

  const baseSlug = slugify(name);

  if (!baseSlug) {
    return res.status(400).json({ error: "Room name needs letters or numbers" });
  }

  let slug = baseSlug;
  let exists = await Room.exists({ slug });

  for (let attempt = 0; exists && attempt < 5; attempt += 1) {
    slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
    exists = await Room.exists({ slug });
  }

  if (exists) {
    return res.status(409).json({ error: "A room with that name already exists" });
  }

  const topicIndex = DEFAULT_ROOMS.findIndex((room) => room.topic === topic);
  const accent =
    topicIndex >= 0
      ? DEFAULT_ROOMS[topicIndex].accent
      : TOPIC_ACCENTS[Math.floor(Math.random() * TOPIC_ACCENTS.length)];

  const room = await Room.create({
    name,
    slug,
    description,
    topic,
    accent,
    icon: "chatbubbles-outline",
    createdBy: req.currentUser._id,
  });

  return res.status(201).json({ room: serializeRoom(room) });
});

export const getRoomBySlug = asyncHandler(async (req, res) => {
  await ensureDefaultRooms();

  const slug = String(req.params.slug || "").toLowerCase();
  const room = await Room.findOne({ slug }).populate({
    path: "createdBy",
    select: PUBLIC_USER_FIELDS,
  });

  if (!room) {
    return res.status(404).json({ error: "Room not found" });
  }

  return res.status(200).json({ room: serializeRoom(room) });
});

export const getRoomMessages = asyncHandler(async (req, res) => {
  const slug = String(req.params.slug || "").toLowerCase();
  const room = await Room.findOne({ slug }).select("_id");

  if (!room) {
    return res.status(404).json({ error: "Room not found" });
  }

  const { page, limit } = getPagination(req.query, { defaultLimit: 30, maxLimit: 50 });
  const total = await RoomMessage.countDocuments({ room: room._id });

  // Page 1 is the newest window. Each page returns its messages in
  // chronological order so the chat renders top-to-bottom naturally.
  const end = Math.max(total - (page - 1) * limit, 0);
  const start = Math.max(end - limit, 0);
  const take = end - start;

  const messages =
    take > 0
      ? await RoomMessage.find({ room: room._id })
          .sort({ createdAt: 1, _id: 1 })
          .skip(start)
          .limit(take)
          .populate({ path: "user", select: PUBLIC_USER_FIELDS })
          .populate(populateReplyPreview)
      : [];

  return res.status(200).json({
    messages: messages.map((message) => serializeRoomMessage(message)),
    pagination: paginationMeta({ page, limit, total }),
  });
});

export const createRoomMessage = asyncHandler(async (req, res) => {
  const slug = String(req.params.slug || "").toLowerCase();
  const room = await Room.findOne({ slug }).select("_id slug name");

  if (!room) {
    return res.status(404).json({ error: "Room not found" });
  }

  const content = typeof req.body.content === "string" ? req.body.content.trim() : "";
  const code = typeof req.body.code === "string" ? req.body.code.trim() : "";
  const language =
    typeof req.body.language === "string"
      ? req.body.language.trim().toLowerCase().slice(0, 24)
      : "";

  if (!content && !code) {
    return res.status(400).json({ error: "Message cannot be empty" });
  }

  if (content.length > 2000) {
    return res.status(400).json({ error: "Message must be at most 2000 characters" });
  }

  if (code.length > 6000) {
    return res.status(400).json({ error: "Code must be at most 6000 characters" });
  }

  let replyTo = null;

  if (req.body.replyTo) {
    if (!mongoose.isValidObjectId(req.body.replyTo)) {
      return res.status(400).json({ error: "Invalid reply target" });
    }

    replyTo = await RoomMessage.findOne({
      _id: req.body.replyTo,
      room: room._id,
    }).select("_id user room");

    if (!replyTo) {
      return res.status(404).json({ error: "Pesan yang dibalas tidak ditemukan" });
    }
  }

  const message = await RoomMessage.create({
    room: room._id,
    user: req.currentUser._id,
    content,
    code,
    language: code ? language || "text" : "",
    replyTo: replyTo?._id ?? null,
  });

  await Room.updateOne({ _id: room._id }, { $inc: { messagesCount: 1 } });
  await message.populate({ path: "user", select: PUBLIC_USER_FIELDS });
  await message.populate(populateReplyPreview);

  if (replyTo) {
    await createNotification({
      from: req.currentUser._id,
      to: replyTo.user,
      type: "room_reply",
      room: room._id,
      roomMessage: message._id,
      roomSlug: room.slug,
    });
  }

  return res.status(201).json({ message: serializeRoomMessage(message) });
});

export const deleteRoomMessage = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid message id" });
  }

  const message = await RoomMessage.findById(id).select("room user");

  if (!message) {
    return res.status(404).json({ error: "Message not found" });
  }

  const room = await Room.findById(message.room).select("createdBy");

  const isOwner = message.user.toString() === req.currentUser._id.toString();
  const isRoomOwner = room?.createdBy?.toString() === req.currentUser._id.toString();

  if (!isOwner && !isRoomOwner && !req.isAdmin) {
    return res.status(403).json({ error: "You can only delete your own messages" });
  }

  await RoomMessage.deleteOne({ _id: message._id });
  await Room.updateOne(
    { _id: message.room, messagesCount: { $gt: 0 } },
    { $inc: { messagesCount: -1 } }
  );
  await Notification.deleteMany({ roomMessage: message._id });

  return res.status(200).json({ message: "Message deleted", messageId: message._id });
});
