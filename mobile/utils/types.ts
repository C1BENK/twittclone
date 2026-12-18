export type User = {
  _id: string;
  clerkId?: string;
  email?: string;
  username: string;
  firstName: string;
  lastName: string;
  profilePicture: string;
  bannerImage: string;
  bio: string;
  location: string;
  headline?: string;
  skills?: string[];
  githubUrl?: string;
  websiteUrl?: string;
  openToCollaborate?: boolean;
  verified: boolean;
  founder?: boolean;
  isPrivate?: boolean;
  hasRequested?: boolean;
  followersCount: number;
  followingCount: number;
  postsCount?: number;
  isFollowing?: boolean;
  createdAt: string;
  updatedAt?: string;
};

export type Post = {
  _id: string;
  content: string;
  image: string;
  user: User;
  likesCount: number;
  commentsCount: number;
  isLiked: boolean;
  createdAt: string;
  updatedAt?: string;
};

export type Comment = {
  _id: string;
  content: string;
  user: User;
  post: string;
  likesCount: number;
  isLiked: boolean;
  createdAt: string;
  updatedAt?: string;
};

export type NotificationType =
  | "like"
  | "comment"
  | "follow"
  | "follow_request"
  | "thread_reply"
  | "room_reply";

export type NotificationThreadPreview = {
  _id: string;
  title: string;
  category?: string;
  createdAt: string;
};

export type NotificationThreadReplyPreview = {
  _id: string;
  body: string;
  createdAt: string;
};

export type NotificationRoomPreview = {
  _id: string;
  name: string;
  slug: string;
};

export type NotificationRoomMessagePreview = {
  _id: string;
  content: string;
  code?: string;
  createdAt: string;
};

export type Notification = {
  _id: string;
  type: NotificationType;
  read: boolean;
  from: User;
  post: Pick<Post, "_id" | "content" | "image" | "createdAt"> | null;
  comment: Pick<Comment, "_id" | "content" | "createdAt"> | null;
  thread?: NotificationThreadPreview | null;
  threadReply?: NotificationThreadReplyPreview | null;
  room?: NotificationRoomPreview | null;
  roomMessage?: NotificationRoomMessagePreview | null;
  roomSlug?: string | null;
  createdAt: string;
};

export type ContributionCategory = "ui" | "fitur" | "bug" | "lainnya";

export type Contribution = {
  _id: string;
  title: string;
  body: string;
  category: ContributionCategory;
  user: User;
  votesCount: number;
  isVoted: boolean;
  createdAt: string;
  updatedAt?: string;
};

export type ContributionsResponse = PaginatedResponse<Contribution, "contributions">;

export type Pagination = {
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
};

export type PaginatedResponse<T, K extends string> = {
  pagination: Pagination;
} & Record<K, T[]>;

export type PostsResponse = PaginatedResponse<Post, "posts">;
export type CommentsResponse = PaginatedResponse<Comment, "comments">;
export type NotificationsResponse = PaginatedResponse<Notification, "notifications"> & {
  unreadCount: number;
};

export type Room = {
  _id: string;
  name: string;
  slug: string;
  description: string;
  topic: string;
  accent: string;
  icon?: string;
  createdBy?: User | string | null;
  isDefault: boolean;
  messagesCount: number;
  createdAt: string;
  updatedAt?: string;
};

export type RoomMessageReply = {
  _id: string;
  content: string;
  code?: string;
  user?: User | null;
};

export type RoomMessage = {
  _id: string;
  room: string;
  user: User;
  content: string;
  code: string;
  language: string;
  replyTo?: RoomMessageReply | null;
  createdAt: string;
};

export type Snippet = {
  _id: string;
  title: string;
  description: string;
  language: string;
  code: string;
  tags: string[];
  user: User;
  likesCount: number;
  isLiked: boolean;
  createdAt: string;
};

export type Thread = {
  _id: string;
  title: string;
  body: string;
  category: string;
  tags: string[];
  user: User;
  likesCount: number;
  repliesCount: number;
  viewsCount: number;
  isSolved: boolean;
  isLiked: boolean;
  createdAt: string;
};

export type ThreadReply = {
  _id: string;
  thread: string;
  body: string;
  user: User;
  createdAt: string;
};

export type Collab = {
  _id: string;
  title: string;
  description: string;
  rolesNeeded: string[];
  skills: string[];
  projectUrl: string;
  status: "open" | "closed";
  user: User;
  interestedCount: number;
  isInterested: boolean;
  createdAt: string;
};

export type RoomsResponse = { rooms: Room[] };
export type RoomMessagesResponse = PaginatedResponse<RoomMessage, "messages">;
export type SnippetsResponse = PaginatedResponse<Snippet, "snippets">;
export type ThreadsResponse = PaginatedResponse<Thread, "threads">;
export type RepliesResponse = PaginatedResponse<ThreadReply, "replies">;
export type CollabsResponse = PaginatedResponse<Collab, "collabs">;
