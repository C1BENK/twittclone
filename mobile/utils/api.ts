import axios, { type AxiosInstance } from "axios";
import Constants from "expo-constants";
import { useAuth } from "@clerk/expo";
import { useMemo } from "react";

import { getAdminToken } from "./adminToken";
import type {
  Comment,
  CommentsResponse,
  Notification,
  NotificationsResponse,
  Post,
  PostsResponse,
  User,
} from "./types";

const getDevHost = () => {
  const hostUri = Constants.expoConfig?.hostUri;
  return hostUri?.split(":")[0];
};

const devHost = getDevHost();

export const API_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (devHost ? `http://${devHost}:5001/api` : "http://localhost:5001/api");

export const useApiClient = (): AxiosInstance => {
  const { getToken } = useAuth();

  return useMemo(() => {
    const client = axios.create({
      baseURL: API_URL,
      timeout: 20000,
    });

    client.interceptors.request.use(async (config) => {
      // Hidden admin sessions take precedence over Clerk when present.
      const token = (await getAdminToken()) || (await getToken());

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      return config;
    });

    return client;
  }, [getToken]);
};

type ApiClient = AxiosInstance;

export const userApi = {
  syncUser: async (api: ApiClient) => {
    const response = await api.post<{ user: User }>("/users/sync");
    return response.data.user;
  },

  getCurrentUser: async (api: ApiClient): Promise<User> => {
    try {
      const response = await api.get<{ user: User }>("/users/me");
      return response.data.user;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        await api.post("/users/sync");
        const response = await api.get<{ user: User }>("/users/me");
        return response.data.user;
      }

      throw error;
    }
  },

  getProfile: async (api: ApiClient, username: string): Promise<User> => {
    const response = await api.get<{ user: User }>(
      `/users/profile/${encodeURIComponent(username)}`
    );
    return response.data.user;
  },

  updateProfile: async (api: ApiClient, profile: Partial<User>) => {
    const response = await api.patch<{ user: User }>("/users/me", profile);
    return response.data.user;
  },

  uploadAvatar: async (api: ApiClient, formData: FormData) => {
    const response = await api.post<{ user: User }>("/users/me/avatar", formData);
    return response.data.user;
  },

  uploadBanner: async (api: ApiClient, formData: FormData) => {
    const response = await api.post<{ user: User }>("/users/me/banner", formData);
    return response.data.user;
  },

  searchUsers: async (api: ApiClient, query: string): Promise<User[]> => {
    const response = await api.get<{ users: User[] }>("/users/search", {
      params: { q: query },
    });
    return response.data.users;
  },

  suggestedUsers: async (api: ApiClient): Promise<User[]> => {
    const response = await api.get<{ users: User[] }>("/users/suggested");
    return response.data.users;
  },

  toggleFollow: async (api: ApiClient, userId: string) => {
    const response = await api.post<{
      following: boolean;
      requested: boolean;
      followersCount: number;
      followingCount: number;
      user: User;
    }>(`/users/follow/${userId}`);
    return response.data;
  },

  acceptFollowRequest: async (api: ApiClient, userId: string) => {
    const response = await api.post<{
      following: boolean;
      requested: boolean;
      followersCount: number;
      followingCount: number;
      user: User;
    }>(`/users/follow-requests/${userId}/accept`);
    return response.data;
  },

  declineFollowRequest: async (api: ApiClient, userId: string) => {
    const response = await api.post<{
      following: boolean;
      requested: boolean;
      followersCount: number;
      followingCount: number;
      user: User;
    }>(`/users/follow-requests/${userId}/decline`);
    return response.data;
  },
};

export const postApi = {
  getPosts: async (api: ApiClient, page: number, feed: "for-you" | "following") => {
    const response = await api.get<PostsResponse>("/posts", {
      params: { page, feed },
    });
    return response.data;
  },

  getUserPosts: async (api: ApiClient, username: string, page: number) => {
    const response = await api.get<PostsResponse>(
      `/posts/user/${encodeURIComponent(username)}`,
      { params: { page } }
    );
    return response.data;
  },

  getPost: async (api: ApiClient, postId: string): Promise<Post> => {
    const response = await api.get<{ post: Post }>(`/posts/${postId}`);
    return response.data.post;
  },

  searchPosts: async (api: ApiClient, query: string): Promise<Post[]> => {
    const response = await api.get<{ posts: Post[] }>("/posts/search", {
      params: { q: query },
    });
    return response.data.posts;
  },

  createPost: async (api: ApiClient, formData: FormData): Promise<Post> => {
    // Let axios/react-native set "multipart/form-data; boundary=..." itself.
    const response = await api.post<{ post: Post }>("/posts", formData);
    return response.data.post;
  },

  likePost: async (api: ApiClient, postId: string) => {
    const response = await api.post<{ isLiked: boolean; likesCount: number }>(
      `/posts/${postId}/like`
    );
    return response.data;
  },

  deletePost: async (api: ApiClient, postId: string) => {
    await api.delete(`/posts/${postId}`);
  },
};

export const commentApi = {
  getComments: async (api: ApiClient, postId: string, page = 1) => {
    const response = await api.get<CommentsResponse>(`/comments/post/${postId}`, {
      params: { page },
    });
    return response.data;
  },

  createComment: async (
    api: ApiClient,
    postId: string,
    content: string
  ): Promise<Comment> => {
    const response = await api.post<{ comment: Comment }>(
      `/comments/post/${postId}`,
      { content }
    );
    return response.data.comment;
  },

  likeComment: async (api: ApiClient, commentId: string) => {
    const response = await api.post<{ isLiked: boolean; likesCount: number }>(
      `/comments/${commentId}/like`
    );
    return response.data;
  },

  deleteComment: async (api: ApiClient, commentId: string) => {
    await api.delete(`/comments/${commentId}`);
  },
};

export const notificationApi = {
  getNotifications: async (api: ApiClient, page = 1) => {
    const response = await api.get<NotificationsResponse>("/notifications", {
      params: { page },
    });
    return response.data;
  },

  deleteNotification: async (api: ApiClient, notificationId: string) => {
    await api.delete(`/notifications/${notificationId}`);
  },

  markAllAsRead: async (api: ApiClient) => {
    await api.patch("/notifications/read-all");
  },
};

export type { Comment, Notification, Post, User };
