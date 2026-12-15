import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { showAlert } from "../utils/alert";

import { useApiClient, notificationApi } from "../utils/api";
import { getApiErrorMessage } from "../utils/errors";
import type { Notification, NotificationsResponse } from "../utils/types";
import { useCurrentUser } from "./useCurrentUser";

export const useNotifications = () => {
  const api = useApiClient();
  const queryClient = useQueryClient();
  const {
    currentUser,
    error: currentUserError,
    refetch: refetchCurrentUser,
  } = useCurrentUser();

  // Notification routes require the synced database user as well.
  const hasUser = Boolean(currentUser);

  const query = useInfiniteQuery({
    queryKey: ["notifications"],
    queryFn: ({ pageParam }) => notificationApi.getNotifications(api, pageParam),
    initialPageParam: 1,
    enabled: hasUser,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasMore ? lastPage.pagination.page + 1 : undefined,
  });

  const deleteMutation = useMutation({
    mutationFn: (notificationId: string) => notificationApi.deleteNotification(api, notificationId),
    onMutate: async (notificationId) => {
      await queryClient.cancelQueries({ queryKey: ["notifications"] });

      const previous = queryClient.getQueryData<InfiniteData<NotificationsResponse>>([
        "notifications",
      ]);

      queryClient.setQueryData<InfiniteData<NotificationsResponse>>(
        ["notifications"],
        (current) =>
          current
            ? {
                ...current,
                pages: current.pages.map((page) => {
                  const removed = page.notifications.find((item) => item._id === notificationId);
                  const notifications = page.notifications.filter(
                    (item) => item._id !== notificationId
                  );

                  return {
                    ...page,
                    notifications,
                    unreadCount: Math.max(
                      page.unreadCount - (removed && !removed.read ? 1 : 0),
                      0
                    ),
                  };
                }),
              }
            : current
      );

      return { previous };
    },
    onError: (error, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["notifications"], context.previous);
      }
      showAlert("Could not remove notification", getApiErrorMessage(error));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => notificationApi.markAllAsRead(api),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["notifications"] });

      const previous = queryClient.getQueryData<InfiniteData<NotificationsResponse>>([
        "notifications",
      ]);

      queryClient.setQueryData<InfiniteData<NotificationsResponse>>(
        ["notifications"],
        (current) =>
          current
            ? {
                ...current,
                pages: current.pages.map((page) => ({
                  ...page,
                  unreadCount: 0,
                  notifications: page.notifications.map((item) => ({ ...item, read: true })),
                })),
              }
            : current
      );

      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["notifications"], context.previous);
      }
    },
  });

  const notifications =
    query.data?.pages.flatMap((page) => page.notifications) ?? [];
  const unreadCount = query.data?.pages[0]?.unreadCount ?? 0;

  return {
    notifications: notifications as Notification[],
    unreadCount,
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
    deleteNotification: deleteMutation.mutate,
    isDeletingNotification: deleteMutation.isPending,
    markAllAsRead: markAllReadMutation.mutate,
    isMarkingAllRead: markAllReadMutation.isPending,
  };
};
