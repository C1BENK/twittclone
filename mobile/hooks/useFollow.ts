import { useMutation, useQueryClient } from "@tanstack/react-query";
import { showAlert } from "../utils/alert";

import { useApiClient, userApi } from "../utils/api";
import { getApiErrorMessage } from "../utils/errors";
import type { User } from "../utils/types";

export const useFollow = (username?: string) => {
  const api = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => userApi.toggleFollow(api, userId),
    onSuccess: (data) => {
      queryClient.setQueryData<User>(["userProfile", data.user.username], (current) =>
        current
          ? {
              ...current,
              isFollowing: data.following,
              hasRequested: data.requested,
              followersCount: data.followersCount,
            }
          : current
      );

      if (username) {
        queryClient.setQueryData<User>(["userProfile", username], (current) =>
          current
            ? {
                ...current,
                isFollowing: data.following,
                hasRequested: data.requested,
                followersCount: data.followersCount,
              }
            : current
        );
      }

      queryClient.setQueryData<User>(["currentUser"], (current) =>
        current ? { ...current, followingCount: data.followingCount } : current
      );

      queryClient.invalidateQueries({ queryKey: ["userSearch"] });
      queryClient.invalidateQueries({ queryKey: ["suggestedUsers"] });
      queryClient.invalidateQueries({ queryKey: ["posts", "following"] });
    },
    onError: (error) => {
      showAlert("Gagal memperbarui status ikuti", getApiErrorMessage(error));
    },
  });
};

// Accept/decline pending follow requests addressed to the current user
// (shown as actions on "follow_request" notifications).
export const useFollowRequestActions = () => {
  const api = useApiClient();
  const queryClient = useQueryClient();

  const invalidateFollowState = () => {
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
    queryClient.invalidateQueries({ queryKey: ["currentUser"] });
    queryClient.invalidateQueries({ queryKey: ["userProfile"] });
    queryClient.invalidateQueries({ queryKey: ["userSearch"] });
    queryClient.invalidateQueries({ queryKey: ["suggestedUsers"] });
    queryClient.invalidateQueries({ queryKey: ["posts"] });
  };

  const acceptMutation = useMutation({
    mutationFn: (userId: string) => userApi.acceptFollowRequest(api, userId),
    onSuccess: invalidateFollowState,
    onError: (error) => {
      showAlert("Gagal menerima permintaan", getApiErrorMessage(error));
    },
  });

  const declineMutation = useMutation({
    mutationFn: (userId: string) => userApi.declineFollowRequest(api, userId),
    onSuccess: invalidateFollowState,
    onError: (error) => {
      showAlert("Gagal menolak permintaan", getApiErrorMessage(error));
    },
  });

  return {
    acceptRequest: (userId: string) => acceptMutation.mutate(userId),
    declineRequest: (userId: string) => declineMutation.mutate(userId),
    isWorking: acceptMutation.isPending || declineMutation.isPending,
  };
};
