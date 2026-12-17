import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";

import { forumApi, useApiClient } from "../utils/api";
import { showAlert } from "../utils/alert";
import { getApiErrorMessage } from "../utils/errors";
import type { Thread, ThreadReply, ThreadsResponse } from "../utils/types";
import { useCurrentUser } from "./useCurrentUser";

export const useThreads = (category = "all") => {
  const api = useApiClient();
  const queryClient = useQueryClient();
  const { currentUser, error: currentUserError } = useCurrentUser();

  const query = useInfiniteQuery({
    queryKey: ["threads", category],
    queryFn: ({ pageParam }) =>
      forumApi.getThreads(api, {
        page: pageParam,
        category: category === "all" ? undefined : category,
      }),
    initialPageParam: 1,
    enabled: Boolean(currentUser),
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasMore ? lastPage.pagination.page + 1 : undefined,
  });

  const likeMutation = useMutation({
    mutationFn: (threadId: string) => forumApi.likeThread(api, threadId),
    onMutate: async (threadId) => {
      await queryClient.cancelQueries({ queryKey: ["threads"] });
      queryClient.setQueriesData<InfiniteData<ThreadsResponse>>(
        { queryKey: ["threads"] },
        (current) =>
          current
            ? {
                ...current,
                pages: current.pages.map((page) => ({
                  ...page,
                  threads: page.threads.map((thread) =>
                    thread._id === threadId
                      ? {
                          ...thread,
                          isLiked: !thread.isLiked,
                          likesCount: Math.max(
                            thread.likesCount + (thread.isLiked ? -1 : 1),
                            0
                          ),
                        }
                      : thread
                  ),
                })),
              }
            : current
      );
    },
    onError: (error) => {
      showAlert("Gagal menyukai diskusi", getApiErrorMessage(error));
      queryClient.invalidateQueries({ queryKey: ["threads"] });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["threads"] });
      queryClient.invalidateQueries({ queryKey: ["thread"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (threadId: string) => forumApi.deleteThread(api, threadId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["threads"] });
    },
    onError: (error) => {
      showAlert("Gagal menghapus diskusi", getApiErrorMessage(error));
    },
  });

  const threads = query.data?.pages.flatMap((page) => page.threads) ?? [];

  return {
    threads,
    isLoading: query.isLoading || (!currentUser && !currentUserError),
    isRefetching: query.isRefetching,
    isFetchingNextPage: query.isFetchingNextPage,
    hasNextPage: Boolean(query.hasNextPage),
    error: query.error ?? currentUserError,
    refetch: query.refetch,
    fetchNextPage: query.fetchNextPage,
    toggleLike: likeMutation.mutate,
    deleteThread: deleteMutation.mutate,
  };
};

export const useThread = (id?: string) => {
  const api = useApiClient();

  return useQuery({
    queryKey: ["thread", id],
    queryFn: () => forumApi.getThread(api, id as string),
    enabled: Boolean(id),
  });
};

export const useThreadActions = (threadId?: string) => {
  const api = useApiClient();
  const queryClient = useQueryClient();
  const queryKey = ["thread", threadId];

  const likeMutation = useMutation({
    mutationFn: () => forumApi.likeThread(api, threadId as string),
    onSuccess: (data) => {
      queryClient.setQueryData<Thread>(queryKey, (current) =>
        current ? { ...current, isLiked: data.isLiked, likesCount: data.likesCount } : current
      );
      queryClient.invalidateQueries({ queryKey: ["threads"] });
    },
    onError: (error) => {
      showAlert("Gagal menyukai diskusi", getApiErrorMessage(error));
    },
  });

  const solvedMutation = useMutation({
    mutationFn: () => forumApi.toggleSolved(api, threadId as string),
    onSuccess: (thread) => {
      queryClient.setQueryData<Thread>(queryKey, thread);
      queryClient.invalidateQueries({ queryKey: ["threads"] });
    },
    onError: (error) => {
      showAlert("Gagal mengubah status", getApiErrorMessage(error));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => forumApi.deleteThread(api, threadId as string),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["threads"] });
    },
    onError: (error) => {
      showAlert("Gagal menghapus diskusi", getApiErrorMessage(error));
    },
  });

  return {
    toggleLike: () => likeMutation.mutate(),
    isLiking: likeMutation.isPending,
    toggleSolved: () => solvedMutation.mutate(),
    isTogglingSolved: solvedMutation.isPending,
    deleteThread: () => deleteMutation.mutateAsync(),
    isDeleting: deleteMutation.isPending,
  };
};

export const useThreadReplies = (threadId?: string) => {
  const api = useApiClient();
  const queryClient = useQueryClient();
  const queryKey = ["threadReplies", threadId];

  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => forumApi.getReplies(api, threadId as string, pageParam),
    initialPageParam: 1,
    enabled: Boolean(threadId),
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasMore ? lastPage.pagination.page + 1 : undefined,
  });

  const createMutation = useMutation({
    mutationFn: (body: string) => forumApi.createReply(api, threadId as string, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: ["thread", threadId] });
      queryClient.invalidateQueries({ queryKey: ["threads"] });
    },
    onError: (error) => {
      showAlert("Gagal mengirim balasan", getApiErrorMessage(error));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (replyId: string) => forumApi.deleteReply(api, replyId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: ["thread", threadId] });
      queryClient.invalidateQueries({ queryKey: ["threads"] });
    },
    onError: (error) => {
      showAlert("Gagal menghapus balasan", getApiErrorMessage(error));
    },
  });

  const replies = query.data?.pages.flatMap((page) => page.replies) ?? [];

  return {
    replies,
    isLoading: query.isLoading,
    isFetchingNextPage: query.isFetchingNextPage,
    hasNextPage: Boolean(query.hasNextPage),
    fetchNextPage: query.fetchNextPage,
    refetch: query.refetch,
    createReply: createMutation.mutate,
    createReplyAsync: createMutation.mutateAsync,
    isReplying: createMutation.isPending,
    deleteReply: deleteMutation.mutate,
  };
};

export const useCreateThread = () => {
  const api = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { title: string; body: string; category: string; tags: string }) =>
      forumApi.createThread(api, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["threads"] });
    },
    onError: (error) => {
      showAlert("Gagal membuat diskusi", getApiErrorMessage(error));
    },
  });
};

export type { Thread, ThreadReply };
