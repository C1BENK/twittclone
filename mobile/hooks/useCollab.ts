import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { collabApi, useApiClient } from "../utils/api";
import { showAlert } from "../utils/alert";
import { getApiErrorMessage } from "../utils/errors";
import { useCurrentUser } from "./useCurrentUser";

export const useCollabs = (status: "open" | "closed" | "all" = "all") => {
  const api = useApiClient();
  const queryClient = useQueryClient();
  const { currentUser, error: currentUserError } = useCurrentUser();

  const query = useInfiniteQuery({
    queryKey: ["collabs", status],
    queryFn: ({ pageParam }) =>
      collabApi.getCollabs(api, { page: pageParam, status }),
    initialPageParam: 1,
    enabled: Boolean(currentUser),
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasMore ? lastPage.pagination.page + 1 : undefined,
  });

  const interestMutation = useMutation({
    mutationFn: (collabId: string) => collabApi.toggleInterest(api, collabId),
    onError: (error) => {
      showAlert("Gagal memperbarui minat", getApiErrorMessage(error));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["collabs"] });
    },
  });

  const statusMutation = useMutation({
    mutationFn: (collabId: string) => collabApi.toggleStatus(api, collabId),
    onError: (error) => {
      showAlert("Gagal mengubah status proyek", getApiErrorMessage(error));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["collabs"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (collabId: string) => collabApi.deleteCollab(api, collabId),
    onError: (error) => {
      showAlert("Gagal menghapus proyek", getApiErrorMessage(error));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["collabs"] });
    },
  });

  const collabs = query.data?.pages.flatMap((page) => page.collabs) ?? [];

  return {
    collabs,
    isLoading: query.isLoading || (!currentUser && !currentUserError),
    isRefetching: query.isRefetching,
    isFetchingNextPage: query.isFetchingNextPage,
    hasNextPage: Boolean(query.hasNextPage),
    error: query.error ?? currentUserError,
    refetch: query.refetch,
    fetchNextPage: query.fetchNextPage,
    toggleInterest: interestMutation.mutate,
    toggleStatus: statusMutation.mutate,
    deleteCollab: deleteMutation.mutate,
    isWorking: interestMutation.isPending || statusMutation.isPending,
  };
};

export const useCreateCollab = () => {
  const api = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: {
      title: string;
      description: string;
      rolesNeeded: string;
      skills: string;
      projectUrl: string;
    }) => collabApi.createCollab(api, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["collabs"] });
    },
    onError: (error) => {
      showAlert("Gagal membuat proyek kolaborasi", getApiErrorMessage(error));
    },
  });
};
