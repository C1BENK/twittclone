import { useQuery } from "@tanstack/react-query";

import { useApiClient, postApi, userApi } from "../utils/api";

export const useSearchUsers = (query: string) => {
  const api = useApiClient();
  const trimmed = query.trim();

  const { data, isLoading, error } = useQuery({
    queryKey: ["userSearch", trimmed],
    queryFn: () => userApi.searchUsers(api, trimmed),
    enabled: trimmed.length >= 2,
    staleTime: 15 * 1000,
  });

  return { users: data ?? [], isLoading, error };
};

export const useSearchPosts = (query: string) => {
  const api = useApiClient();
  const trimmed = query.trim();

  const { data, isLoading, error } = useQuery({
    queryKey: ["postSearch", trimmed],
    queryFn: () => postApi.searchPosts(api, trimmed),
    enabled: trimmed.length >= 2,
    staleTime: 15 * 1000,
  });

  return { posts: data ?? [], isLoading, error };
};

export const useSuggestedUsers = () => {
  const api = useApiClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ["suggestedUsers"],
    queryFn: () => userApi.suggestedUsers(api),
    staleTime: 60 * 1000,
  });

  return { users: data ?? [], isLoading, error };
};
