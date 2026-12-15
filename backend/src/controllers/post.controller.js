import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import Comment from "../models/comment.model.js";
import Notification from "../models/notification.model.js";
import Post from "../models/post.model.js";
import User from "../models/user.model.js";
import {
  destroyImage,
  saveImageLocally,
  uploadImageBuffer,
} from "../config/cloudinary.js";
import { ENV } from "../config/env.js";
import { getPagination, paginationMeta } from "../utils/pagination.js";
import { PUBLIC_USER_FIELDS, serializePost } from "../utils/serialize.js";
import { createNotification, removeNotification } from "../utils/notification.js";
import { escapeRegex } from "../utils/regex.js";

const populatePostUser = { path: "user", select: PUBLIC_USER_FIELDS };

// Authors whose private posts must stay hidden from the current user:
// everyone private except the user themselves and accounts they follow.
const getHiddenPrivateAuthorIds = async (currentUser) => {
  const privateUsers = await User.find({
    isPrivate: true,
    _id: { $ne: currentUser._id, $nin: currentUser.following },
  })
    .select("_id")
    .lean();

  return privateUsers.map((user) => user._id);
};

const canViewAuthorPosts = (authorId, currentUser) =>
  authorId.toString() === currentUser._id.toString() ||
  currentUser.following.some((id) => id.toString() === authorId.toString());

export const getPosts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const feed = req.query.feed === "following" ? "following" : "for-you";
  const filter = {};

  if (feed === "following") {
    filter.user = { $in: [...req.currentUser.following, req.currentUser._id] };
  } else {
    const hiddenAuthorIds = await getHiddenPrivateAuthorIds(req.currentUser);

    if (hiddenAuthorIds.length > 0) {
      filter.user = { $nin: hiddenAuthorIds };
    }
  }

  const [total, posts] = await Promise.all([
    Post.countDocuments(filter),
    Post.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate(populatePostUser),
  ]);

  return res.status(200).json({
    posts: posts.map((post) => serializePost(post, req.currentUser._id)),
    pagination: paginationMeta({ page, limit, total }),
  });
});

export const getUserPosts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const username = req.params.username?.toLowerCase();

  const user = await User.findOne({ username }).select("_id isPrivate");

  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  if (user.isPrivate && !canViewAuthorPosts(user._id, req.currentUser)) {
    return res.status(200).json({
      posts: [],
      pagination: paginationMeta({ page, limit, total: 0 }),
    });
  }

  const filter = { user: user._id };
  const [total, posts] = await Promise.all([
    Post.countDocuments(filter),
    Post.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate(populatePostUser),
  ]);

  return res.status(200).json({
    posts: posts.map((post) => serializePost(post, req.currentUser._id)),
    pagination: paginationMeta({ page, limit, total }),
  });
});

export const getPostById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid post id" });
  }

  const post = await Post.findById(id).populate(populatePostUser);

  if (!post) {
    return res.status(404).json({ error: "Post not found" });
  }

  if (post.user?.isPrivate && !canViewAuthorPosts(post.user._id, req.currentUser)) {
    return res.status(404).json({ error: "Post not found" });
  }

  return res.status(200).json({ post: serializePost(post, req.currentUser._id) });
});

export const searchPosts = asyncHandler(async (req, res) => {
  const query = (req.query.q || "").trim();

  if (query.length < 2) {
    return res.status(200).json({ posts: [] });
  }

  const regex = new RegExp(escapeRegex(query), "i");
  const hiddenAuthorIds = await getHiddenPrivateAuthorIds(req.currentUser);
  const filter = { content: regex };

  if (hiddenAuthorIds.length > 0) {
    filter.user = { $nin: hiddenAuthorIds };
  }

  const posts = await Post.find(filter)
    .sort({ createdAt: -1 })
    .limit(20)
    .populate(populatePostUser);

  return res.status(200).json({
    posts: posts.map((post) => serializePost(post, req.currentUser._id)),
  });
});

export const createPost = asyncHandler(async (req, res) => {
  const content = typeof req.body.content === "string" ? req.body.content.trim() : "";

  if (!content && !req.file) {
    return res.status(400).json({ error: "Post must contain text or an image" });
  }

  let image = "";
  let imagePublicId = "";

  if (req.file) {
    try {
      const uploaded = await uploadImageBuffer(req.file.buffer);
      image = uploaded.secure_url;
      imagePublicId = uploaded.public_id;
    } catch (error) {
      console.error("Cloudinary upload failed:", error.message);

      // Serverless (Vercel) filesystem is ephemeral, so the local-disk
      // fallback cannot persist there — fail cleanly instead.
      if (ENV.VERCEL) {
        return res.status(502).json({
          error: "Could not upload the image right now. Please try again.",
        });
      }

      console.error("Storing image locally as fallback");
      try {
        const saved = await saveImageLocally(req.file.buffer, req.file.mimetype);
        image = `${req.protocol}://${req.get("host")}/uploads/${saved.fileName}`;
        imagePublicId = saved.publicId;
      } catch (localError) {
        console.error("Local image save failed:", localError.message);

        return res.status(502).json({
          error: "Could not upload the image right now. Please try again.",
        });
      }
    }
  }

  const post = await Post.create({
    user: req.currentUser._id,
    content,
    image,
    imagePublicId,
  });

  await post.populate(populatePostUser);

  return res.status(201).json({
    post: serializePost(post, req.currentUser._id),
  });
});

export const likePost = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid post id" });
  }

  const post = await Post.findById(id).select("user likes");

  if (!post) {
    return res.status(404).json({ error: "Post not found" });
  }

  const isLiked = post.likes.some(
    (userId) => userId.toString() === req.currentUser._id.toString()
  );

  const updatePipeline = isLiked
    ? [
        { $set: { likes: { $setDifference: [{ $ifNull: ["$likes", []] }, [req.currentUser._id]] } } },
        { $set: { likesCount: { $size: "$likes" } } },
      ]
    : [
        { $set: { likes: { $setUnion: [{ $ifNull: ["$likes", []] }, [req.currentUser._id]] } } },
        { $set: { likesCount: { $size: "$likes" } } },
      ];

  const updatedPost = await Post.findByIdAndUpdate(post._id, updatePipeline, {
    new: true,
    select: "likesCount",
    updatePipeline: true,
  });

  if (isLiked) {
    await removeNotification({
      from: req.currentUser._id,
      to: post.user,
      type: "like",
      post: post._id,
    });
  } else {
    await createNotification({
      from: req.currentUser._id,
      to: post.user,
      type: "like",
      post: post._id,
    });
  }

  return res.status(200).json({
    isLiked: !isLiked,
    likesCount: updatedPost.likesCount,
  });
});

export const deletePost = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid post id" });
  }

  const post = await Post.findById(id).select("user imagePublicId");

  if (!post) {
    return res.status(404).json({ error: "Post not found" });
  }

  if (post.user.toString() !== req.currentUser._id.toString()) {
    return res.status(403).json({ error: "You can only delete your own posts" });
  }

  await Promise.all([
    Post.deleteOne({ _id: post._id }),
    Comment.deleteMany({ post: post._id }),
    Notification.deleteMany({ post: post._id }),
    destroyImage(post.imagePublicId),
  ]);

  return res.status(200).json({ message: "Post deleted", postId: post._id });
});
