import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import Contribution, { CONTRIBUTION_CATEGORIES } from "../models/contribution.model.js";
import { PUBLIC_USER_FIELDS, serializeContribution } from "../utils/serialize.js";
import { getPagination, paginationMeta } from "../utils/pagination.js";

const populateContributionUser = { path: "user", select: PUBLIC_USER_FIELDS };

const normalizeCategory = (category) =>
  CONTRIBUTION_CATEGORIES.includes(category) ? category : "ui";

export const getContributions = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  const category =
    typeof req.query.category === "string" ? req.query.category.trim().toLowerCase() : "";

  if (category && category !== "all" && CONTRIBUTION_CATEGORIES.includes(category)) {
    filter.category = category;
  }

  const [total, contributions] = await Promise.all([
    Contribution.countDocuments(filter),
    Contribution.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate(populateContributionUser),
  ]);

  return res.status(200).json({
    contributions: contributions.map((item) =>
      serializeContribution(item, req.currentUser._id)
    ),
    pagination: paginationMeta({ page, limit, total }),
  });
});

export const createContribution = asyncHandler(async (req, res) => {
  const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
  const body = typeof req.body.body === "string" ? req.body.body.trim() : "";
  const category = normalizeCategory(
    typeof req.body.category === "string" ? req.body.category.trim().toLowerCase() : ""
  );

  if (title.length < 5 || title.length > 120) {
    return res.status(400).json({ error: "Judul harus 5 sampai 120 karakter" });
  }

  if (body.length < 10 || body.length > 2000) {
    return res.status(400).json({ error: "Penjelasan harus 10 sampai 2000 karakter" });
  }

  const contribution = await Contribution.create({
    title,
    body,
    category,
    user: req.currentUser._id,
  });

  await contribution.populate(populateContributionUser);

  return res.status(201).json({
    contribution: serializeContribution(contribution, req.currentUser._id),
  });
});

export const toggleContributionVote = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid idea id" });
  }

  const contribution = await Contribution.findById(id).select("votes");

  if (!contribution) {
    return res.status(404).json({ error: "Ide tidak ditemukan" });
  }

  const isVoted = contribution.votes.some(
    (userId) => userId.toString() === req.currentUser._id.toString()
  );

  const pipeline = isVoted
    ? [
        {
          $set: {
            votes: {
              $setDifference: [{ $ifNull: ["$votes", []] }, [req.currentUser._id]],
            },
          },
        },
      ]
    : [
        {
          $set: {
            votes: { $setUnion: [{ $ifNull: ["$votes", []] }, [req.currentUser._id]] },
          },
        },
      ];

  pipeline.push({ $set: { votesCount: { $size: "$votes" } } });

  const updated = await Contribution.findByIdAndUpdate(contribution._id, pipeline, {
    new: true,
    select: "votesCount",
    updatePipeline: true,
  });

  return res.status(200).json({
    isVoted: !isVoted,
    votesCount: updated.votesCount,
  });
});

export const deleteContribution = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid idea id" });
  }

  const contribution = await Contribution.findById(id).select("user");

  if (!contribution) {
    return res.status(404).json({ error: "Ide tidak ditemukan" });
  }

  if (contribution.user.toString() !== req.currentUser._id.toString() && !req.isAdmin) {
    return res.status(403).json({ error: "Kamu hanya bisa menghapus idemu sendiri" });
  }

  await Contribution.deleteOne({ _id: contribution._id });

  return res.status(200).json({ message: "Ide dihapus", contributionId: contribution._id });
});
