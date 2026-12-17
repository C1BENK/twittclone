import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import Collab from "../models/collab.model.js";
import { getPagination, paginationMeta } from "../utils/pagination.js";
import { sanitizeList } from "../utils/sanitize.js";
import { PUBLIC_USER_FIELDS, serializeCollab } from "../utils/serialize.js";

const populateCollabUser = { path: "user", select: PUBLIC_USER_FIELDS };

export const getCollabs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  const status =
    typeof req.query.status === "string" ? req.query.status.trim().toLowerCase() : "";

  if (status === "open" || status === "closed") {
    filter.status = status;
  }

  const [total, collabs] = await Promise.all([
    Collab.countDocuments(filter),
    Collab.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate(populateCollabUser),
  ]);

  return res.status(200).json({
    collabs: collabs.map((collab) => serializeCollab(collab, req.currentUser._id)),
    pagination: paginationMeta({ page, limit, total }),
  });
});

export const createCollab = asyncHandler(async (req, res) => {
  const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
  const description =
    typeof req.body.description === "string" ? req.body.description.trim() : "";
  const projectUrl =
    typeof req.body.projectUrl === "string" ? req.body.projectUrl.trim().slice(0, 200) : "";
  const rolesNeeded = sanitizeList(req.body.rolesNeeded, {
    maxItems: 6,
    maxLength: 30,
    lowercase: false,
  });
  const skills = sanitizeList(req.body.skills, {
    maxItems: 8,
    maxLength: 24,
    lowercase: true,
  });

  if (title.length < 3 || title.length > 100) {
    return res.status(400).json({ error: "Title must be 3-100 characters" });
  }

  if (description.length < 5 || description.length > 800) {
    return res.status(400).json({ error: "Description must be 5-800 characters" });
  }

  const collab = await Collab.create({
    user: req.currentUser._id,
    title,
    description,
    rolesNeeded,
    skills,
    projectUrl,
  });

  await collab.populate(populateCollabUser);

  return res.status(201).json({
    collab: serializeCollab(collab, req.currentUser._id),
  });
});

export const toggleCollabInterest = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid collaboration id" });
  }

  const collab = await Collab.findById(id).select("user interested");

  if (!collab) {
    return res.status(404).json({ error: "Collaboration not found" });
  }

  if (collab.user.toString() === req.currentUser._id.toString()) {
    return res.status(400).json({ error: "This is your own project" });
  }

  const isInterested = collab.interested.some(
    (userId) => userId.toString() === req.currentUser._id.toString()
  );

  const pipeline = isInterested
    ? [
        {
          $set: {
            interested: {
              $setDifference: [{ $ifNull: ["$interested", []] }, [req.currentUser._id]],
            },
          },
        },
      ]
    : [
        {
          $set: {
            interested: {
              $setUnion: [{ $ifNull: ["$interested", []] }, [req.currentUser._id]],
            },
          },
        },
      ];

  pipeline.push({ $set: { interestedCount: { $size: "$interested" } } });

  const updated = await Collab.findByIdAndUpdate(collab._id, pipeline, {
    new: true,
    select: "interestedCount",
    updatePipeline: true,
  });

  return res.status(200).json({
    isInterested: !isInterested,
    interestedCount: updated.interestedCount,
  });
});

export const toggleCollabStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid collaboration id" });
  }

  const collab = await Collab.findById(id);

  if (!collab) {
    return res.status(404).json({ error: "Collaboration not found" });
  }

  if (collab.user.toString() !== req.currentUser._id.toString()) {
    return res.status(403).json({ error: "Only the author can change this status" });
  }

  collab.status = collab.status === "open" ? "closed" : "open";
  await collab.save();
  await collab.populate(populateCollabUser);

  return res.status(200).json({
    collab: serializeCollab(collab, req.currentUser._id),
  });
});

export const deleteCollab = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid collaboration id" });
  }

  const collab = await Collab.findById(id).select("user");

  if (!collab) {
    return res.status(404).json({ error: "Collaboration not found" });
  }

  if (collab.user.toString() !== req.currentUser._id.toString() && !req.isAdmin) {
    return res.status(403).json({ error: "You can only delete your own collaborations" });
  }

  await Collab.deleteOne({ _id: collab._id });

  return res.status(200).json({ message: "Collaboration deleted", collabId: collab._id });
});
