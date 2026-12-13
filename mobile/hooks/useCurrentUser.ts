import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@clerk/expo";

import { useApiClient, userApi } from "../utils/api";

export const useCurrentUser = () => {
  const api = useApiClient();
  const { isSignedIn } = useAuth();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["currentUser"],
    queryFn: () => userApi.getCurrentUser(api),
    enabled: Boolean(isSignedIn),
    staleTime: 60 * 1000,
    retry: 2,
  });

  return { currentUser: data, isLoading, error, refetch };
};
