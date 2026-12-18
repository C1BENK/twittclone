import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { roomApi, useApiClient } from "../utils/api";
import { showAlert } from "../utils/alert";
import { getApiErrorMessage } from "../utils/errors";
import { useCurrentUser } from "./useCurrentUser";

export const useRooms = () => {
  const api = useApiClient();
  const { currentUser, error: currentUserError } = useCurrentUser();

  const query = useQuery({
    queryKey: ["rooms"],
    queryFn: () => roomApi.getRooms(api),
    enabled: Boolean(currentUser),
    staleTime: 20 * 1000,
  });

  return {
    rooms: query.data ?? [],
    isLoading: query.isLoading || (!currentUser && !currentUserError),
    isRefetching: query.isRefetching,
    error: query.error ?? currentUserError,
    refetch: query.refetch,
  };
};

export const useRoom = (slug?: string) => {
  const api = useApiClient();

  return useQuery({
    queryKey: ["room", slug],
    queryFn: () => roomApi.getRoom(api, slug as string),
    enabled: Boolean(slug),
  });
};

export const useRoomMessages = (slug?: string) => {
  const api = useApiClient();
  const queryClient = useQueryClient();
  const queryKey = ["roomMessages", slug];

  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => roomApi.getMessages(api, slug as string, pageParam),
    initialPageParam: 1,
    enabled: Boolean(slug),
    refetchInterval: 4000,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasMore ? lastPage.pagination.page + 1 : undefined,
  });

  const sendMutation = useMutation({
    mutationFn: (payload: {
      content?: string;
      code?: string;
      language?: string;
      replyTo?: string;
    }) => roomApi.sendMessage(api, slug as string, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: ["room", slug] });
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
    },
    onError: (error) => {
      showAlert("Gagal mengirim pesan", getApiErrorMessage(error));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (messageId: string) => roomApi.deleteMessage(api, messageId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: ["room", slug] });
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
    },
    onError: (error) => {
      showAlert("Gagal menghapus pesan", getApiErrorMessage(error));
    },
  });

  const messages = query.data
    ? [...query.data.pages].reverse().flatMap((page) => page.messages)
    : [];

  return {
    messages,
    isLoading: query.isLoading,
    isRefetching: query.isRefetching,
    isFetchingNextPage: query.isFetchingNextPage,
    hasNextPage: Boolean(query.hasNextPage),
    fetchNextPage: query.fetchNextPage,
    refetch: query.refetch,
    error: query.error,
    sendMessage: sendMutation.mutate,
    sendMessageAsync: sendMutation.mutateAsync,
    isSending: sendMutation.isPending,
    deleteMessage: deleteMutation.mutate,
  };
};

export const useCreateRoom = () => {
  const api = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { name: string; description: string; topic: string }) =>
      roomApi.createRoom(api, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
    },
    onError: (error) => {
      showAlert("Gagal membuat room", getApiErrorMessage(error));
    },
  });
};
