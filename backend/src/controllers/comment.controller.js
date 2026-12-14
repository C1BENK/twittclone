import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import Comment from "../models/comment.model.js";
import Notification from "../models/notification.model.js";
import Post from "../models/post.model.js";
import { getPagination, paginationMeta } from "../utils/pagination.js";
import { PUBLIC_USER_FIELDS, serializeComment } from "../utils/serialize.js";
import { createNotification, removeNotification } from "../utils/notification.js";

const populateCommentUser = { path: "user", select: PUBLIC_USER_FIELDS };

export const getComments = asyncHandler(async (req, res) => {
  const { postId } = req.params;

  if (!mongoose.isValidObjectId(postId)) {
    return res.status(400).json({ error: "Invalid post id" });
  }

  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 20 });
  const filter = { post: postId };

  const [total, comments] = await Promise.all([
    Comment.countDocuments(filter),
    Comment.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate(populateCommentUser),
  ]);

  return res.status(200).json({
    comments: comments.map((comment) => serializeComment(comment, req.currentUser._id)),
    pagination: paginationMeta({ page, limit, total }),
  });
});

export const createComment = asyncHandler(async (req, res) => {
  const { postId } = req.params;
  const content = typeof req.body.content === "string" ? req.body.content.trim() : "";

  if (!mongoose.isValidObjectId(postId)) {
    return res.status(400).json({ error: "Invalid post id" });
  }

  if (!content) {
    return res.status(400).json({ error: "Comment cannot be empty" });
  }

  const post = await Post.findById(postId).select("user");

  if (!post) {
    return res.status(404).json({ error: "Post not found" });
  }

  const comment = await Comment.create({
    user: req.currentUser._id,
    post: post._id,
    content,
  });

  await Post.updateOne(
    { _id: post._id },
    [
      {
        $set: {
          comments: { $setUnion: [{ $ifNull: ["$comments", []] }, [comment._id]] },
        },
      },
      { $set: { commentsCount: { $size: "$comments" } } },
    ],
    { updatePipeline: true }
  );

  await createNotification({
    from: req.currentUser._id,
    to: post.user,
    type: "comment",
    post: post._id,
    comment: comment._id,
  });

  await comment.populate(populateCommentUser);

  return res.status(201).json({
    comment: serializeComment(comment, req.currentUser._id),
  });
});

export const likeComment = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid comment id" });
  }

  const comment = await Comment.findById(id).select("user post likes");

  if (!comment) {
    return res.status(404).json({ error: "Comment not found" });
  }

  const isLiked = comment.likes.some(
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

  const updatedComment = await Comment.findByIdAndUpdate(comment._id, updatePipeline, {
    new: true,
    select: "likesCount",
    updatePipeline: true,
  });

  if (isLiked) {
    await removeNotification({
      from: req.currentUser._id,
      to: comment.user,
      type: "like",
      post: comment.post,
      comment: comment._id,
    });
  } else {
    await createNotification({
      from: req.currentUser._id,
      to: comment.user,
      type: "like",
      post: comment.post,
      comment: comment._id,
    });
  }

  return res.status(200).json({
    isLiked: !isLiked,
    likesCount: updatedComment.likesCount,
  });
});

export const deleteComment = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid comment id" });
  }

  const comment = await Comment.findById(id).select("user post");

  if (!comment) {
    return res.status(404).json({ error: "Comment not found" });
  }

  const post = await Post.findById(comment.post).select("user");

  const isCommentOwner = comment.user.toString() === req.currentUser._id.toString();
  const isPostOwner = post?.user.toString() === req.currentUser._id.toString();

  if (!isCommentOwner && !isPostOwner) {
    return res.status(403).json({ error: "You cannot delete this comment" });
  }

  await Promise.all([
    Comment.deleteOne({ _id: comment._id }),
    Notification.deleteMany({ comment: comment._id }),
    Post.updateOne(
      { _id: comment.post },
      [
        { $set: { comments: { $setDifference: [{ $ifNull: ["$comments", []] }, [comment._id]] } } },
        { $set: { commentsCount: { $size: "$comments" } } },
      ],
      { updatePipeline: true }
    ),
  ]);

  return res.status(200).json({ message: "Comment deleted", commentId: comment._id });
});
