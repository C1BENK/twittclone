import {
  useMutation,
  useQuery,
  useQueryClient,
  useInfiniteQuery,
  type InfiniteData,
} from "@tanstack/react-query";
import { showAlert } from "../utils/alert";

import { useApiClient, postApi } from "../utils/api";
import { getApiErrorMessage } from "../utils/errors";
import type { Post, PostsResponse } from "../utils/types";
import { useCurrentUser } from "./useCurrentUser";

type Feed = "for-you" | "following";

const togglePostLike = (post: Post, postId: string) =>
  post._id === postId
    ? {
        ...post,
        isLiked: !post.isLiked,
        likesCount: Math.max(post.likesCount + (post.isLiked ? -1 : 1), 0),
      }
    : post;

export const usePosts = (username?: string, feed: Feed = "for-you") => {
  const api = useApiClient();
  const queryClient = useQueryClient();
  const {
    currentUser,
    error: currentUserError,
    refetch: refetchCurrentUser,
  } = useCurrentUser();
  const queryKey = username ? ["userPosts", username] : ["posts", feed];

  // Every feed endpoint requires the signed-in user to exist in the database.
  // Waiting for it prevents the first request from 404ing before sync finishes.
  const hasUser = Boolean(currentUser);

  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) =>
      username
        ? postApi.getUserPosts(api, username, pageParam)
        : postApi.getPosts(api, pageParam, feed),
    initialPageParam: 1,
    enabled: hasUser,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasMore ? lastPage.pagination.page + 1 : undefined,
  });

  const likeMutation = useMutation({
    mutationFn: (postId: string) => postApi.likePost(api, postId),
    onMutate: async (postId) => {
      await queryClient.cancelQueries({ queryKey });

      const previous = queryClient.getQueryData<InfiniteData<PostsResponse>>(queryKey);

      queryClient.setQueryData<InfiniteData<PostsResponse>>(queryKey, (current) =>
        current
          ? {
              ...current,
              pages: current.pages.map((page) => ({
                ...page,
                posts: page.posts.map((post) => togglePostLike(post, postId)),
              })),
            }
          : current
      );

      queryClient.setQueryData<Post>(["post", postId], (current) =>
        current ? togglePostLike(current, postId) : current
      );

      return { previous };
    },
    onError: (error, postId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKey, context.previous);
      }
      queryClient.setQueryData<Post>(["post", postId], (current) =>
        current ? togglePostLike(current, postId) : current
      );
      showAlert("Gagal memperbarui suka", getApiErrorMessage(error));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: ["post"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (postId: string) => postApi.deletePost(api, postId),
    onSuccess: (_data, postId) => {
      queryClient.removeQueries({ queryKey: ["post", postId] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["userPosts"] });
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
    },
    onError: (error) => {
      showAlert("Postingan gagal dihapus", getApiErrorMessage(error));
    },
  });

  const posts = query.data?.pages.flatMap((page) => page.posts) ?? [];

  return {
    posts,
    isLoading: query.isLoading || (!hasUser && !currentUserError),
    isRefetching: query.isRefetching,
    isFetchingNextPage: query.isFetchingNextPage,
    hasNextPage: Boolean(query.hasNextPage),
    error: query.error ?? currentUserError,
    refetch: async () => {
      await refetchCurrentUser();
      return query.refetch();
    },
    fetchNextPage: query.fetchNextPage,
    toggleLike: likeMutation.mutate,
    deletePost: deleteMutation.mutate,
  };
};

export const usePost = (postId?: string) => {
  const api = useApiClient();

  return useQuery({
    queryKey: ["post", postId],
    queryFn: () => postApi.getPost(api, postId as string),
    enabled: Boolean(postId),
  });
};

export const usePostLike = (postId?: string) => {
  const api = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => postApi.likePost(api, postId as string),
    onSuccess: (data) => {
      queryClient.setQueryData<Post>(["post", postId], (current) =>
        current ? { ...current, isLiked: data.isLiked, likesCount: data.likesCount } : current
      );
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["userPosts"] });
    },
  });
};

export const useLikePost = () => {
  const api = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (postId: string) => postApi.likePost(api, postId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["postSearch"] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["userPosts"] });
      queryClient.invalidateQueries({ queryKey: ["post"] });
    },
    onError: (error) => {
      showAlert("Gagal memperbarui suka", getApiErrorMessage(error));
    },
  });
};

export const useDeletePost = (onSuccess?: (postId: string) => void) => {
  const api = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (postId: string) => postApi.deletePost(api, postId),
    onSuccess: (_data, postId) => {
      queryClient.removeQueries({ queryKey: ["post", postId] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["userPosts"] });
      queryClient.invalidateQueries({ queryKey: ["postSearch"] });
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
      onSuccess?.(postId);
    },
    onError: (error) => {
      showAlert("Postingan gagal dihapus", getApiErrorMessage(error));
    },
  });
};
