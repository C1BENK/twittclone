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

export type NotificationType = "like" | "comment" | "follow" | "follow_request";

export type Notification = {
  _id: string;
  type: NotificationType;
  read: boolean;
  from: User;
  post: Pick<Post, "_id" | "content" | "image" | "createdAt"> | null;
  comment: Pick<Comment, "_id" | "content" | "createdAt"> | null;
  createdAt: string;
};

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
