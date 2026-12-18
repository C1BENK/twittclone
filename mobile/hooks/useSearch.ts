import { useQuery } from "@tanstack/react-query";

import { useApiClient, postApi, userApi } from "../utils/api";
import { useCurrentUser } from "./useCurrentUser";

// The backend already excludes the signed-in user, but filter again on the
// client so a stale cache (e.g. results fetched under another account)
// can never render your own account with a Follow button.
const withoutCurrentUser = <T extends { _id: string }>(users: T[], currentUserId?: string) =>
  currentUserId ? users.filter((user) => user._id !== currentUserId) : users;

export const useSearchUsers = (query: string) => {
  const api = useApiClient();
  const { currentUser } = useCurrentUser();
  const trimmed = query.trim();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["userSearch", trimmed],
    queryFn: () => userApi.searchUsers(api, trimmed),
    enabled: trimmed.length >= 2,
    staleTime: 15 * 1000,
  });

  return {
    users: withoutCurrentUser(data ?? [], currentUser?._id),
    isLoading,
    error,
    refetch,
  };
};

export const useSearchPosts = (query: string) => {
  const api = useApiClient();
  const trimmed = query.trim();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["postSearch", trimmed],
    queryFn: () => postApi.searchPosts(api, trimmed),
    enabled: trimmed.length >= 2,
    staleTime: 15 * 1000,
  });

  return { posts: data ?? [], isLoading, error, refetch };
};

export const useSuggestedUsers = () => {
  const api = useApiClient();
  const { currentUser } = useCurrentUser();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["suggestedUsers"],
    queryFn: () => userApi.suggestedUsers(api),
    staleTime: 60 * 1000,
  });

  return {
    users: withoutCurrentUser(data ?? [], currentUser?._id),
    isLoading,
    error,
    refetch,
  };
};
