import asyncHandler from "express-async-handler";
import { clerkClient, getAuth } from "@clerk/express";
import mongoose from "mongoose";

import {
  destroyImage,
  saveImageLocally,
  uploadImageBuffer,
} from "../config/cloudinary.js";
import { ENV } from "../config/env.js";
import Post from "../models/post.model.js";
import User from "../models/user.model.js";
import { createNotification, removeNotification } from "../utils/notification.js";
import { sanitizeList } from "../utils/sanitize.js";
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
    `${PUBLIC_USER_FIELDS} followers following followRequests`
  );

  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  const isFollowing = req.currentUser.following.some(
    (id) => id.toString() === user._id.toString()
  );
  const isOwnProfile = req.currentUser._id.toString() === user._id.toString();
  const hasRequested = (user.followRequests || []).some(
    (id) => id.toString() === req.currentUser._id.toString()
  );
  // Private accounts only expose their posts to followers (and themselves).
  const canViewPosts = isOwnProfile || !user.isPrivate || isFollowing;
  const postsCount = canViewPosts ? await Post.countDocuments({ user: user._id }) : 0;

  return res.status(200).json({
    user: { ...serializeUser(user, { isFollowing, hasRequested }), postsCount },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  // Note: "founder" is deliberately NOT editable here — it is granted
  // manually in the database, never through the profile form.
  const allowedTextFields = [
    "firstName",
    "lastName",
    "bio",
    "location",
    "headline",
    "githubUrl",
    "websiteUrl",
    "profilePicture",
    "bannerImage",
  ];
  const allowedBooleanFields = ["isPrivate", "openToCollaborate"];
  const updates = {};

  for (const field of allowedTextFields) {
    if (req.body[field] !== undefined) {
      updates[field] = typeof req.body[field] === "string" ? req.body[field].trim() : req.body[field];
    }
  }

  for (const field of allowedBooleanFields) {
    if (req.body[field] !== undefined) {
      updates[field] = Boolean(req.body[field]);
    }
  }

  if (req.body.skills !== undefined) {
    updates.skills = sanitizeList(req.body.skills, {
      maxItems: 12,
      maxLength: 24,
      lowercase: false,
    });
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

// Recovers the Cloudinary/local identifier from a stored image URL so the
// previous file can be deleted when a profile/banner image is replaced.
const extractImagePublicId = (url) => {
  if (!url || typeof url !== "string") return "";

  if (url.startsWith("local:")) return url;
  if (url.includes("/uploads/")) return `local:${url.split("/uploads/").pop()}`;

  const match = url.match(/\/image\/upload\/(?:v\d+\/)?(.+)$/);
  return match ? match[1].replace(/\.[a-z0-9]+$/i, "") : "";
};

const handleProfileImageUpload = async (req, res, field) => {
  if (!req.file) {
    return res.status(400).json({ error: "Image file is required" });
  }

  let imageUrl = "";
  let publicId = "";

  try {
    const uploaded = await uploadImageBuffer(req.file.buffer, "x-clone/profile");
    imageUrl = uploaded.secure_url;
    publicId = uploaded.public_id;
  } catch (error) {
    console.error("Cloudinary profile upload failed:", error.message);

    if (ENV.VERCEL) {
      return res.status(502).json({
        error: "Could not upload the image right now. Please try again.",
      });
    }

    try {
      const saved = await saveImageLocally(req.file.buffer, req.file.mimetype);
      imageUrl = `${req.protocol}://${req.get("host")}/uploads/${saved.fileName}`;
      publicId = saved.publicId;
    } catch (localError) {
      console.error("Local image save failed:", localError.message);

      return res.status(502).json({
        error: "Could not upload the image right now. Please try again.",
      });
    }
  }

  const previousPublicId = extractImagePublicId(req.currentUser[field]);

  const user = await User.findByIdAndUpdate(
    req.currentUser._id,
    { [field]: imageUrl },
    { new: true, runValidators: true }
  );

  if (previousPublicId && previousPublicId !== publicId) {
    await destroyImage(previousPublicId);
  }

  return res.status(200).json({ user: serializeUser(user, { isPrivate: true }) });
};

export const uploadAvatar = asyncHandler(async (req, res) =>
  handleProfileImageUpload(req, res, "profilePicture")
);

export const uploadBanner = asyncHandler(async (req, res) =>
  handleProfileImageUpload(req, res, "bannerImage")
);

export const toggleFollow = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid user id" });
  }

  if (id === req.currentUser._id.toString()) {
    return res.status(400).json({ error: "You cannot follow yourself" });
  }

  const targetUser = await User.findById(id).select(
    "username followersCount followingCount isPrivate followRequests"
  );

  if (!targetUser) {
    return res.status(404).json({ error: "User not found" });
  }

  const isFollowing = req.currentUser.following.some(
    (followedId) => followedId.toString() === targetUser._id.toString()
  );

  // Private accounts do not accept instant follows: create (or cancel) a
  // follow request instead, and notify the account owner about it.
  const hasRequested = (targetUser.followRequests || []).some(
    (requesterId) => requesterId.toString() === req.currentUser._id.toString()
  );

  if (!isFollowing && targetUser.isPrivate) {
    if (hasRequested) {
      await User.updateOne(
        { _id: targetUser._id },
        { $pull: { followRequests: req.currentUser._id } }
      );
      await removeNotification({
        from: req.currentUser._id,
        to: targetUser._id,
        type: "follow_request",
      });
    } else {
      await User.updateOne(
        { _id: targetUser._id },
        { $addToSet: { followRequests: req.currentUser._id } }
      );
      await createNotification({
        from: req.currentUser._id,
        to: targetUser._id,
        type: "follow_request",
      });
    }

    const freshTarget = await User.findById(targetUser._id).select(PUBLIC_USER_FIELDS);

    return res.status(200).json({
      following: false,
      requested: !hasRequested,
      followersCount: freshTarget.followersCount,
      followingCount: req.currentUser.followingCount,
      user: serializeUser(freshTarget, { isFollowing: false, hasRequested: !hasRequested }),
    });
  }

  // Counts are incremented/decremented (not recomputed from array size) so
  // display counts that intentionally differ from the stored arrays — e.g.
  // the founder account's follower total — survive follow/unfollow cycles.
  const mePipeline = isFollowing
    ? [
        { $set: { following: { $setDifference: [{ $ifNull: ["$following", []] }, [targetUser._id]] } } },
        { $set: { followingCount: { $subtract: [{ $ifNull: ["$followingCount", 0] }, 1] } } },
      ]
    : [
        { $set: { following: { $setUnion: [{ $ifNull: ["$following", []] }, [targetUser._id]] } } },
        { $set: { followingCount: { $add: [{ $ifNull: ["$followingCount", 0] }, 1] } } },
      ];

  const targetPipeline = isFollowing
    ? [
        { $set: { followers: { $setDifference: [{ $ifNull: ["$followers", []] }, [req.currentUser._id]] } } },
        { $set: { followersCount: { $subtract: [{ $ifNull: ["$followersCount", 0] }, 1] } } },
      ]
    : [
        { $set: { followers: { $setUnion: [{ $ifNull: ["$followers", []] }, [req.currentUser._id]] } } },
        { $set: { followersCount: { $add: [{ $ifNull: ["$followersCount", 0] }, 1] } } },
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
    requested: false,
    followersCount: freshTarget.followersCount,
    followingCount: freshMe.followingCount,
    user: serializeUser(freshTarget, { isFollowing: !isFollowing }),
  });
});

// Accepts a pending follow request addressed to the current user.
export const acceptFollowRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid user id" });
  }

  if (id === req.currentUser._id.toString()) {
    return res.status(400).json({ error: "You cannot follow yourself" });
  }

  const requester = await User.findById(id).select("username followingCount");

  if (!requester) {
    return res.status(404).json({ error: "User not found" });
  }

  const hasRequest = (req.currentUser.followRequests || []).some(
    (requesterId) => requesterId.toString() === requester._id.toString()
  );

  if (!hasRequest) {
    return res.status(404).json({ error: "No follow request from this user" });
  }

  await Promise.all([
    User.updateOne(
      { _id: req.currentUser._id },
      [
        { $set: { followers: { $setUnion: [{ $ifNull: ["$followers", []], }, [requester._id]] } } },
        { $set: { followersCount: { $add: [{ $ifNull: ["$followersCount", 0] }, 1] } } },
      ],
      { updatePipeline: true }
    ),
    User.updateOne(
      { _id: requester._id },
      [
        { $set: { following: { $setUnion: [{ $ifNull: ["$following", []], }, [req.currentUser._id]] } } },
        { $set: { followingCount: { $add: [{ $ifNull: ["$followingCount", 0] }, 1] } } },
      ],
      { updatePipeline: true }
    ),
    User.updateOne(
      { _id: req.currentUser._id },
      { $pull: { followRequests: requester._id } }
    ),
  ]);

  await removeNotification({
    from: requester._id,
    to: req.currentUser._id,
    type: "follow_request",
  });
  await createNotification({
    from: requester._id,
    to: req.currentUser._id,
    type: "follow",
  });

  const [freshMe, freshRequester] = await Promise.all([
    User.findById(req.currentUser._id).select("followersCount"),
    User.findById(requester._id).select(PUBLIC_USER_FIELDS),
  ]);

  return res.status(200).json({
    following: true,
    requested: false,
    followersCount: freshMe.followersCount,
    followingCount: freshRequester.followingCount,
    user: serializeUser(freshRequester, { isFollowing: true }),
  });
});

// Declines (removes) a pending follow request addressed to the current user.
export const declineFollowRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid user id" });
  }

  const requester = await User.findById(id).select("followingCount");

  if (!requester) {
    return res.status(404).json({ error: "User not found" });
  }

  await User.updateOne(
    { _id: req.currentUser._id },
    { $pull: { followRequests: requester._id } }
  );
  await removeNotification({
    from: requester._id,
    to: req.currentUser._id,
    type: "follow_request",
  });

  return res.status(200).json({
    following: false,
    requested: false,
    followersCount: req.currentUser.followersCount,
    followingCount: requester.followingCount,
    user: serializeUser(requester, { isFollowing: false }),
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
    .select(`${PUBLIC_USER_FIELDS} followRequests`)
    .sort({ followersCount: -1, username: 1 })
    .limit(20);

  return res.status(200).json({
    users: users.map((user) =>
      serializeUser(user, {
        isFollowing: followingIds.has(user._id.toString()),
        hasRequested: (user.followRequests || []).some(
          (requesterId) => requesterId.toString() === req.currentUser._id.toString()
        ),
      })
    ),
  });
});

export const getSuggestedUsers = asyncHandler(async (req, res) => {
  const users = await User.find({
    _id: { $ne: req.currentUser._id, $nin: req.currentUser.following },
  })
    .select(`${PUBLIC_USER_FIELDS} followRequests`)
    .sort({ followersCount: -1, createdAt: -1 })
    .limit(5);

  return res.status(200).json({
    users: users.map((user) =>
      serializeUser(user, {
        hasRequested: (user.followRequests || []).some(
          (requesterId) => requesterId.toString() === req.currentUser._id.toString()
        ),
      })
    ),
  });
});
