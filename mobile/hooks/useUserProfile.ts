import { useQuery } from "@tanstack/react-query";

import { useApiClient, userApi } from "../utils/api";

export const useUserProfile = (username?: string) => {
  const api = useApiClient();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["userProfile", username],
    queryFn: () => userApi.getProfile(api, username as string),
    enabled: Boolean(username),
    staleTime: 30 * 1000,
  });

  return { user: data, isLoading, error, refetch };
};
