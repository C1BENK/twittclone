import { useEffect, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@clerk/expo";

import { useApiClient, userApi } from "../utils/api";

export const useUserSync = () => {
  const { isSignedIn } = useAuth();
  const api = useApiClient();
  const queryClient = useQueryClient();
  const hasSynced = useRef(false);

  const syncUserMutation = useMutation({
    mutationFn: () => userApi.syncUser(api),
    retry: 3,
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
    onSuccess: (user) => {
      queryClient.setQueryData(["currentUser"], user);
      // The feed endpoints need the database user, so refresh anything that
      // may have been requested before the sync completed.
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["userPosts"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: (error) => {
      console.log("User sync failed", error);
      hasSynced.current = false;
    },
  });

  useEffect(() => {
    if (!isSignedIn) {
      hasSynced.current = false;
      return;
    }

    if (!hasSynced.current) {
      hasSynced.current = true;
      syncUserMutation.mutate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSignedIn]);

  return null;
};
