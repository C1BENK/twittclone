import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import Snippet from "../models/snippet.model.js";
import { getPagination, paginationMeta } from "../utils/pagination.js";
import { escapeRegex } from "../utils/regex.js";
import { sanitizeList } from "../utils/sanitize.js";
import { PUBLIC_USER_FIELDS, serializeSnippet } from "../utils/serialize.js";

const populateSnippetUser = { path: "user", select: PUBLIC_USER_FIELDS };

export const getSnippets = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  const language =
    typeof req.query.language === "string" ? req.query.language.trim().toLowerCase() : "";
  const query = typeof req.query.q === "string" ? req.query.q.trim() : "";

  if (language && language !== "all") {
    filter.language = language;
  }

  if (query.length >= 2) {
    const regex = new RegExp(escapeRegex(query), "i");
    filter.$or = [{ title: regex }, { description: regex }, { tags: regex }, { language: regex }];
  }

  const [total, snippets] = await Promise.all([
    Snippet.countDocuments(filter),
    Snippet.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate(populateSnippetUser),
  ]);

  return res.status(200).json({
    snippets: snippets.map((snippet) => serializeSnippet(snippet, req.currentUser._id)),
    pagination: paginationMeta({ page, limit, total }),
  });
});

export const getSnippetById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid snippet id" });
  }

  const snippet = await Snippet.findById(id).populate(populateSnippetUser);

  if (!snippet) {
    return res.status(404).json({ error: "Snippet not found" });
  }

  return res.status(200).json({
    snippet: serializeSnippet(snippet, req.currentUser._id),
  });
});

export const createSnippet = asyncHandler(async (req, res) => {
  const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
  const description =
    typeof req.body.description === "string" ? req.body.description.trim() : "";
  const code = typeof req.body.code === "string" ? req.body.code.trim() : "";
  const language =
    typeof req.body.language === "string"
      ? req.body.language.trim().toLowerCase().slice(0, 24)
      : "";
  const tags = sanitizeList(req.body.tags, { maxItems: 6, maxLength: 20, lowercase: true });

  if (title.length < 3 || title.length > 100) {
    return res.status(400).json({ error: "Title must be 3-100 characters" });
  }

  if (description.length > 280) {
    return res.status(400).json({ error: "Description must be at most 280 characters" });
  }

  if (!code) {
    return res.status(400).json({ error: "Code is required" });
  }

  if (code.length > 8000) {
    return res.status(400).json({ error: "Code must be at most 8000 characters" });
  }

  const snippet = await Snippet.create({
    user: req.currentUser._id,
    title,
    description,
    code,
    language: language || "text",
    tags,
  });

  await snippet.populate(populateSnippetUser);

  return res.status(201).json({
    snippet: serializeSnippet(snippet, req.currentUser._id),
  });
});

export const likeSnippet = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid snippet id" });
  }

  const snippet = await Snippet.findById(id).select("likes");

  if (!snippet) {
    return res.status(404).json({ error: "Snippet not found" });
  }

  const isLiked = snippet.likes.some(
    (userId) => userId.toString() === req.currentUser._id.toString()
  );

  const pipeline = isLiked
    ? [{ $set: { likes: { $setDifference: [{ $ifNull: ["$likes", []] }, [req.currentUser._id]] } } }]
    : [{ $set: { likes: { $setUnion: [{ $ifNull: ["$likes", []] }, [req.currentUser._id]] } } }];

  pipeline.push({ $set: { likesCount: { $size: "$likes" } } });

  const updated = await Snippet.findByIdAndUpdate(snippet._id, pipeline, {
    new: true,
    select: "likesCount",
    updatePipeline: true,
  });

  return res.status(200).json({
    isLiked: !isLiked,
    likesCount: updated.likesCount,
  });
});

export const deleteSnippet = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid snippet id" });
  }

  const snippet = await Snippet.findById(id).select("user");

  if (!snippet) {
    return res.status(404).json({ error: "Snippet not found" });
  }

  if (snippet.user.toString() !== req.currentUser._id.toString() && !req.isAdmin) {
    return res.status(403).json({ error: "You can only delete your own snippets" });
  }

  await Snippet.deleteOne({ _id: snippet._id });

  return res.status(200).json({ message: "Snippet deleted", snippetId: snippet._id });
});
