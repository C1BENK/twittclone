export const PUBLIC_USER_FIELDS =
  "username firstName lastName profilePicture bannerImage bio location verified founder isPrivate followersCount followingCount createdAt";

const asPlainObject = (document) =>
  typeof document.toObject === "function" ? document.toObject() : { ...document };

const isSameId = (value, otherValue) =>
  value && otherValue ? value.toString() === otherValue.toString() : false;

export const serializeUser = (
  user,
  { isPrivate = false, isFollowing = false, hasRequested = false } = {}
) => {
  const raw = asPlainObject(user);
  const {
    __v,
    email,
    clerkId,
    followers,
    following,
    followRequests,
    ...userFields
  } = raw;

  return {
    ...userFields,
    ...(isPrivate ? { email, clerkId } : {}),
    isFollowing,
    hasRequested,
  };
};

export const serializePost = (post, currentUserId) => {
  const raw = asPlainObject(post);
  const {
    __v,
    imagePublicId,
    likes = [],
    comments = [],
    user,
    ...postFields
  } = raw;

  return {
    ...postFields,
    user: user ? serializeUser(user) : null,
    likesCount: raw.likesCount ?? likes.length,
    isLiked: currentUserId ? likes.some((id) => isSameId(id, currentUserId)) : false,
  };
};

export const serializeComment = (comment, currentUserId) => {
  const raw = asPlainObject(comment);
  const { __v, likes = [], user, ...commentFields } = raw;

  return {
    ...commentFields,
    user: user ? serializeUser(user) : null,
    likesCount: raw.likesCount ?? likes.length,
    isLiked: currentUserId ? likes.some((id) => isSameId(id, currentUserId)) : false,
  };
};

export const serializeNotification = (notification) => {
  const raw = asPlainObject(notification);
  const { __v, from, post, comment, ...fields } = raw;

  return {
    ...fields,
    from: from ? serializeUser(from) : null,
    post: post
      ? {
          _id: post._id,
          content: post.content,
          image: post.image,
          createdAt: post.createdAt,
        }
      : null,
    comment: comment
      ? {
          _id: comment._id,
          content: comment.content,
          createdAt: comment.createdAt,
        }
      : null,
  };
};
