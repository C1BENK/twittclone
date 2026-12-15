import { useState } from "react";
import { useClerk } from "@clerk/expo";
import { useQueryClient } from "@tanstack/react-query";

import { clearAdminToken } from "../utils/adminToken";

// Sign-out flow driven by a custom ConfirmDialog (rendered by the caller).
// Alert.alert button dialogs do not work on react-native-web, which made
// logout impossible there.
export const useSignOut = () => {
  const { signOut } = useClerk();
  const queryClient = useQueryClient();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const handleSignOut = () => {
    setIsConfirmOpen(true);
  };

  const cancelSignOut = () => {
    setIsConfirmOpen(false);
  };

  const confirmSignOut = () => {
    setIsConfirmOpen(false);
    // Drop cached queries so the next account never sees the previous
    // account's search/suggested results (which include this user).
    queryClient.clear();
    clearAdminToken().catch(() => {});
    signOut().catch(() => {});
  };

  return {
    handleSignOut,
    isConfirmOpen,
    cancelSignOut,
    confirmSignOut,
  };
};
