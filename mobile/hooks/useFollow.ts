import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert } from "react-native";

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
      Alert.alert("Could not update follow", getApiErrorMessage(error));
    },
  });
};
