export const PUBLIC_USER_FIELDS =
  "username firstName lastName profilePicture bannerImage bio location headline skills githubUrl websiteUrl openToCollaborate verified founder isPrivate followersCount followingCount createdAt";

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

export const serializeRoom = (room) => {
  const raw = asPlainObject(room);
  const { __v, createdBy, ...fields } = raw;

  return {
    ...fields,
    createdBy: createdBy
      ? typeof createdBy === "object" && createdBy.username
        ? serializeUser(createdBy)
        : createdBy
      : null,
  };
};

const serializeReplyPreview = (reply) => {
  if (!reply || typeof reply !== "object") return reply ?? null;

  const { _id, content, code, user } = asPlainObject(reply);

  return {
    _id,
    content,
    code,
    user: user && typeof user === "object" ? serializeUser(user) : null,
  };
};

export const serializeRoomMessage = (message) => {
  const raw = asPlainObject(message);
  const { __v, user, replyTo, ...fields } = raw;

  return {
    ...fields,
    user: user ? serializeUser(user) : null,
    replyTo: serializeReplyPreview(replyTo),
  };
};

export const serializeSnippet = (snippet, currentUserId) => {
  const raw = asPlainObject(snippet);
  const { __v, likes = [], user, ...fields } = raw;

  return {
    ...fields,
    tags: raw.tags ?? [],
    user: user ? serializeUser(user) : null,
    likesCount: raw.likesCount ?? likes.length,
    isLiked: currentUserId ? likes.some((id) => isSameId(id, currentUserId)) : false,
  };
};

export const serializeThread = (thread, currentUserId) => {
  const raw = asPlainObject(thread);
  const { __v, likes = [], user, ...fields } = raw;

  return {
    ...fields,
    tags: raw.tags ?? [],
    user: user ? serializeUser(user) : null,
    likesCount: raw.likesCount ?? likes.length,
    isLiked: currentUserId ? likes.some((id) => isSameId(id, currentUserId)) : false,
  };
};

export const serializeThreadReply = (reply) => {
  const raw = asPlainObject(reply);
  const { __v, user, ...fields } = raw;

  return {
    ...fields,
    user: user ? serializeUser(user) : null,
  };
};

export const serializeCollab = (collab, currentUserId) => {
  const raw = asPlainObject(collab);
  const { __v, interested = [], user, ...fields } = raw;

  return {
    ...fields,
    rolesNeeded: raw.rolesNeeded ?? [],
    skills: raw.skills ?? [],
    user: user ? serializeUser(user) : null,
    interestedCount: raw.interestedCount ?? interested.length,
    isInterested: currentUserId
      ? interested.some((id) => isSameId(id, currentUserId))
      : false,
  };
};

export const serializeContribution = (contribution, currentUserId) => {
  const raw = asPlainObject(contribution);
  const { __v, votes = [], user, ...fields } = raw;

  return {
    ...fields,
    user: user ? serializeUser(user) : null,
    votesCount: raw.votesCount ?? votes.length,
    isVoted: currentUserId ? votes.some((id) => isSameId(id, currentUserId)) : false,
  };
};

export const serializeNotification = (notification) => {
  const raw = asPlainObject(notification);
  const {
    __v,
    from,
    post,
    comment,
    thread,
    threadReply,
    room,
    roomMessage,
    ...fields
  } = raw;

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
    thread: thread
      ? {
          _id: thread._id,
          title: thread.title,
          category: thread.category,
          createdAt: thread.createdAt,
        }
      : null,
    threadReply: threadReply
      ? {
          _id: threadReply._id,
          body: threadReply.body,
          createdAt: threadReply.createdAt,
        }
      : null,
    room: room
      ? {
          _id: room._id,
          name: room.name,
          slug: room.slug,
        }
      : null,
    roomMessage: roomMessage
      ? {
          _id: roomMessage._id,
          content: roomMessage.content,
          code: roomMessage.code,
          createdAt: roomMessage.createdAt,
        }
      : null,
  };
};
