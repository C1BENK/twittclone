import asyncHandler from "express-async-handler";
import { clerkClient, getAuth } from "@clerk/express";
import mongoose from "mongoose";

import Post from "../models/post.model.js";
import User from "../models/user.model.js";
import { createNotification, removeNotification } from "../utils/notification.js";
import { PUBLIC_USER_FIELDS, serializeUser } from "../utils/serialize.js";
import { buildUniqueUsername, sanitizeUsername } from "../utils/username.js";
import { escapeRegex } from "../utils/regex.js";

const getPrimaryEmail = (clerkUser) => {
  const primary = clerkUser.emailAddresses.find(
    (item) => item.id === clerkUser.primaryEmailAddressId
  );

  return primary?.emailAddress || clerkUser.emailAddresses[0]?.emailAddress || "";
};

export const syncUser = asyncHandler(async (req, res) => {
  // Hidden admin sessions are not Clerk users; their document already
  // exists in MongoDB, so just hand it back.
  if (req.isAdmin) {
    const user = await User.findOne({ clerkId: req.authUserId });

    if (!user) {
      return res.status(404).json({ error: "Admin account is not seeded yet" });
    }

    return res.status(200).json({ user: serializeUser(user, { isPrivate: true }) });
  }

  const { userId } = getAuth(req);

  if (!userId) {
    return res.status(401).json({ error: "Authentication required" });
  }

  const clerkUser = await clerkClient.users.getUser(userId);
  const email = getPrimaryEmail(clerkUser);

  if (!email) {
    return res.status(400).json({ error: "Your account does not have an email address" });
  }

  let user = await User.findOne({ clerkId: userId });
  const fallbackName = clerkUser.firstName || clerkUser.username || email.split("@")[0];
  const firstName = (clerkUser.firstName || fallbackName || "User").slice(0, 50);
  const lastName = (clerkUser.lastName || "").slice(0, 50);

  if (!user) {
    const usernameSeed = clerkUser.username || `${firstName}${lastName}` || email.split("@")[0];
    let username = await buildUniqueUsername(sanitizeUsername(usernameSeed));

    // Two sync calls can race right after sign-in (e.g. the sync mutation and
    // /users/me recovering from a 404), so retry instead of failing on the
    // unique clerkId/username indexes.
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        user = await User.create({
          clerkId: userId,
          email,
          firstName,
          lastName,
          username,
          profilePicture: clerkUser.imageUrl || "",
        });
        break;
      } catch (error) {
        if (error?.code !== 11000) {
          throw error;
        }

        user = await User.findOne({ clerkId: userId });

        if (user) {
          break;
        }

        username = await buildUniqueUsername(sanitizeUsername(usernameSeed));
      }
    }

    if (!user) {
      return res.status(409).json({ error: "Could not sync your account. Please try again." });
    }
  } else {
    user.email = email;
    user.firstName = firstName;
    user.lastName = lastName;
    if (!user.profilePicture && clerkUser.imageUrl) {
      user.profilePicture = clerkUser.imageUrl;
    }
    await user.save();
  }

  return res.status(200).json({ user: serializeUser(user, { isPrivate: true }) });
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  const user = req.currentUser;
  const postsCount = await Post.countDocuments({ user: user._id });

  return res.status(200).json({
    user: { ...serializeUser(user, { isPrivate: true }), postsCount },
  });
});

export const getUserProfile = asyncHandler(async (req, res) => {
  const username = req.params.username?.toLowerCase();

  if (!username) {
    return res.status(400).json({ error: "Username is required" });
  }

  const user = await User.findOne({ username }).select(
    `${PUBLIC_USER_FIELDS} followers following`
  );

  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  const isFollowing = req.currentUser.following.some(
    (id) => id.toString() === user._id.toString()
  );
  const postsCount = await Post.countDocuments({ user: user._id });

  return res.status(200).json({
    user: { ...serializeUser(user, { isFollowing }), postsCount },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = ["firstName", "lastName", "bio", "location", "profilePicture", "bannerImage"];
  const updates = {};

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = typeof req.body[field] === "string" ? req.body[field].trim() : req.body[field];
    }
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ error: "No profile fields provided" });
  }

  const user = await User.findByIdAndUpdate(req.currentUser._id, updates, {
    new: true,
    runValidators: true,
  });

  return res.status(200).json({ user: serializeUser(user, { isPrivate: true }) });
});

export const toggleFollow = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid user id" });
  }

  if (id === req.currentUser._id.toString()) {
    return res.status(400).json({ error: "You cannot follow yourself" });
  }

  const targetUser = await User.findById(id).select("username followersCount");

  if (!targetUser) {
    return res.status(404).json({ error: "User not found" });
  }

  const isFollowing = req.currentUser.following.some(
    (followedId) => followedId.toString() === targetUser._id.toString()
  );

  const mePipeline = isFollowing
    ? [
        { $set: { following: { $setDifference: [{ $ifNull: ["$following", []] }, [targetUser._id]] } } },
        { $set: { followingCount: { $size: "$following" } } },
      ]
    : [
        { $set: { following: { $setUnion: [{ $ifNull: ["$following", []] }, [targetUser._id]] } } },
        { $set: { followingCount: { $size: "$following" } } },
      ];

  const targetPipeline = isFollowing
    ? [
        { $set: { followers: { $setDifference: [{ $ifNull: ["$followers", []] }, [req.currentUser._id]] } } },
        { $set: { followersCount: { $size: "$followers" } } },
      ]
    : [
        { $set: { followers: { $setUnion: [{ $ifNull: ["$followers", []] }, [req.currentUser._id]] } } },
        { $set: { followersCount: { $size: "$followers" } } },
      ];

  await Promise.all([
    User.updateOne({ _id: req.currentUser._id }, mePipeline, { updatePipeline: true }),
    User.updateOne({ _id: targetUser._id }, targetPipeline, { updatePipeline: true }),
  ]);

  if (isFollowing) {
    await removeNotification({
      from: req.currentUser._id,
      to: targetUser._id,
      type: "follow",
    });
  } else {
    await createNotification({
      from: req.currentUser._id,
      to: targetUser._id,
      type: "follow",
    });
  }

  const [freshMe, freshTarget] = await Promise.all([
    User.findById(req.currentUser._id).select("followingCount"),
    User.findById(targetUser._id).select(PUBLIC_USER_FIELDS),
  ]);

  return res.status(200).json({
    following: !isFollowing,
    followersCount: freshTarget.followersCount,
    followingCount: freshMe.followingCount,
    user: serializeUser(freshTarget, { isFollowing: !isFollowing }),
  });
});

export const searchUsers = asyncHandler(async (req, res) => {
  const query = (req.query.q || "").trim();

  if (query.length < 2) {
    return res.status(200).json({ users: [] });
  }

  const regex = new RegExp(`^${escapeRegex(query)}`, "i");
  const followingIds = new Set(req.currentUser.following.map((id) => id.toString()));

  const users = await User.find({
    _id: { $ne: req.currentUser._id },
    $or: [{ username: regex }, { firstName: regex }, { lastName: regex }],
  })
    .select(PUBLIC_USER_FIELDS)
    .sort({ followersCount: -1, username: 1 })
    .limit(20);

  return res.status(200).json({
    users: users.map((user) =>
      serializeUser(user, { isFollowing: followingIds.has(user._id.toString()) })
    ),
  });
});

export const getSuggestedUsers = asyncHandler(async (req, res) => {
  const users = await User.find({
    _id: { $ne: req.currentUser._id, $nin: req.currentUser.following },
  })
    .select(PUBLIC_USER_FIELDS)
    .sort({ followersCount: -1, createdAt: -1 })
    .limit(5);

  return res.status(200).json({ users: users.map((user) => serializeUser(user)) });
});
