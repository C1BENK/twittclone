import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";

import { contributionApi, useApiClient } from "../utils/api";
import { showAlert } from "../utils/alert";
import { getApiErrorMessage } from "../utils/errors";
import type { ContributionsResponse } from "../utils/types";
import { useCurrentUser } from "./useCurrentUser";

export const useContributions = (category = "all") => {
  const api = useApiClient();
  const queryClient = useQueryClient();
  const { currentUser, error: currentUserError } = useCurrentUser();

  const query = useInfiniteQuery({
    queryKey: ["contributions", category],
    queryFn: ({ pageParam }) =>
      contributionApi.getContributions(api, {
        page: pageParam,
        category: category === "all" ? undefined : category,
      }),
    initialPageParam: 1,
    enabled: Boolean(currentUser),
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasMore ? lastPage.pagination.page + 1 : undefined,
  });

  const voteMutation = useMutation({
    mutationFn: (id: string) => contributionApi.toggleVote(api, id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["contributions"] });
      queryClient.setQueriesData<InfiniteData<ContributionsResponse>>(
        { queryKey: ["contributions"] },
        (current) =>
          current
            ? {
                ...current,
                pages: current.pages.map((page) => ({
                  ...page,
                  contributions: page.contributions.map((item) =>
                    item._id === id
                      ? {
                          ...item,
                          isVoted: !item.isVoted,
                          votesCount: Math.max(
                            item.votesCount + (item.isVoted ? -1 : 1),
                            0
                          ),
                        }
                      : item
                  ),
                })),
              }
            : current
      );
    },
    onError: (error) => {
      showAlert("Gagal mengirim dukungan", getApiErrorMessage(error));
      queryClient.invalidateQueries({ queryKey: ["contributions"] });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["contributions"] });
    },
  });

  const createMutation = useMutation({
    mutationFn: (payload: { title: string; body: string; category: string }) =>
      contributionApi.createContribution(api, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contributions"] });
    },
    onError: (error) => {
      showAlert("Gagal mengirim ide", getApiErrorMessage(error));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => contributionApi.deleteContribution(api, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contributions"] });
    },
    onError: (error) => {
      showAlert("Gagal menghapus ide", getApiErrorMessage(error));
    },
  });

  const contributions = query.data?.pages.flatMap((page) => page.contributions) ?? [];

  return {
    contributions,
    isLoading: query.isLoading || (!currentUser && !currentUserError),
    isRefetching: query.isRefetching,
    isFetchingNextPage: query.isFetchingNextPage,
    hasNextPage: Boolean(query.hasNextPage),
    error: query.error ?? currentUserError,
    refetch: query.refetch,
    fetchNextPage: query.fetchNextPage,
    toggleVote: voteMutation.mutate,
    createContributionAsync: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    deleteContribution: deleteMutation.mutate,
  };
};
