import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@clerk/expo";

import { useApiClient, userApi } from "../utils/api";
import { getAdminToken } from "../utils/adminToken";

export const useCurrentUser = () => {
  const api = useApiClient();
  const { isSignedIn } = useAuth();
  const [hasAdminToken, setHasAdminToken] = useState(false);

  useEffect(() => {
    let active = true;

    getAdminToken().then((token) => {
      if (active) setHasAdminToken(Boolean(token));
    });

    return () => {
      active = false;
    };
  }, []);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["currentUser"],
    queryFn: () => userApi.getCurrentUser(api),
    enabled: Boolean(isSignedIn || hasAdminToken),
    staleTime: 60 * 1000,
    retry: 2,
  });

  return { currentUser: data, isLoading, error, refetch };
};
