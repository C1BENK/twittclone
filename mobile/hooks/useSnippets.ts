import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { snippetApi, useApiClient } from "../utils/api";
import { showAlert } from "../utils/alert";
import { getApiErrorMessage } from "../utils/errors";
import type { Snippet, SnippetsResponse } from "../utils/types";
import { useCurrentUser } from "./useCurrentUser";
import type { InfiniteData } from "@tanstack/react-query";

export const useSnippets = (language = "all") => {
  const api = useApiClient();
  const queryClient = useQueryClient();
  const { currentUser, error: currentUserError } = useCurrentUser();

  const query = useInfiniteQuery({
    queryKey: ["snippets", language],
    queryFn: ({ pageParam }) =>
      snippetApi.getSnippets(api, {
        page: pageParam,
        language: language === "all" ? undefined : language,
      }),
    initialPageParam: 1,
    enabled: Boolean(currentUser),
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasMore ? lastPage.pagination.page + 1 : undefined,
  });

  const likeMutation = useMutation({
    mutationFn: (snippetId: string) => snippetApi.likeSnippet(api, snippetId),
    onMutate: async (snippetId) => {
      await queryClient.cancelQueries({ queryKey: ["snippets"] });
      queryClient.setQueriesData<InfiniteData<SnippetsResponse>>(
        { queryKey: ["snippets"] },
        (current) =>
          current
            ? {
                ...current,
                pages: current.pages.map((page) => ({
                  ...page,
                  snippets: page.snippets.map((snippet) =>
                    snippet._id === snippetId
                      ? {
                          ...snippet,
                          isLiked: !snippet.isLiked,
                          likesCount: Math.max(
                            snippet.likesCount + (snippet.isLiked ? -1 : 1),
                            0
                          ),
                        }
                      : snippet
                  ),
                })),
              }
            : current
      );
    },
    onError: (error) => {
      showAlert("Gagal menyukai snippet", getApiErrorMessage(error));
      queryClient.invalidateQueries({ queryKey: ["snippets"] });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["snippets"] });
      queryClient.invalidateQueries({ queryKey: ["snippet"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (snippetId: string) => snippetApi.deleteSnippet(api, snippetId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["snippets"] });
    },
    onError: (error) => {
      showAlert("Gagal menghapus snippet", getApiErrorMessage(error));
    },
  });

  const snippets = query.data?.pages.flatMap((page) => page.snippets) ?? [];

  return {
    snippets,
    isLoading: query.isLoading || (!currentUser && !currentUserError),
    isRefetching: query.isRefetching,
    isFetchingNextPage: query.isFetchingNextPage,
    hasNextPage: Boolean(query.hasNextPage),
    error: query.error ?? currentUserError,
    refetch: query.refetch,
    fetchNextPage: query.fetchNextPage,
    toggleLike: likeMutation.mutate,
    deleteSnippet: deleteMutation.mutate,
  };
};

export const useSnippet = (id?: string) => {
  const api = useApiClient();

  return useQuery({
    queryKey: ["snippet", id],
    queryFn: () => snippetApi.getSnippet(api, id as string),
    enabled: Boolean(id),
  });
};

export const useSnippetActions = (snippetId?: string) => {
  const api = useApiClient();
  const queryClient = useQueryClient();

  const likeMutation = useMutation({
    mutationFn: () => snippetApi.likeSnippet(api, snippetId as string),
    onSuccess: (data) => {
      queryClient.setQueryData<Snippet>(["snippet", snippetId], (current) =>
        current
          ? { ...current, isLiked: data.isLiked, likesCount: data.likesCount }
          : current
      );
      queryClient.invalidateQueries({ queryKey: ["snippets"] });
    },
    onError: (error) => {
      showAlert("Gagal menyukai snippet", getApiErrorMessage(error));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => snippetApi.deleteSnippet(api, snippetId as string),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["snippets"] });
    },
    onError: (error) => {
      showAlert("Gagal menghapus snippet", getApiErrorMessage(error));
    },
  });

  return {
    toggleLike: () => likeMutation.mutate(),
    isLiking: likeMutation.isPending,
    deleteSnippet: () => deleteMutation.mutateAsync(),
    isDeleting: deleteMutation.isPending,
  };
};

export const useCreateSnippet = () => {
  const api = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: {
      title: string;
      description: string;
      language: string;
      code: string;
      tags: string;
    }) => snippetApi.createSnippet(api, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["snippets"] });
    },
    onError: (error) => {
      showAlert("Gagal membagikan snippet", getApiErrorMessage(error));
    },
  });
};
